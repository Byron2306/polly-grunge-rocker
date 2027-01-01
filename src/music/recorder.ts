// Stereo bus after the limiter. PCM is packed off the UI thread and sent in
// 4096-frame blocks. No microphone, media permissions or network requests.
export function wavHeader(frames:number,rate:number){
  const header=new ArrayBuffer(44),v=new DataView(header);
  function write(i:number,text:string){for(const ch of text)v.setUint8(i++,ch.charCodeAt(0));}
  const word=(i:number,n:number)=>v.setUint16(i,n,true);
  const size=(i:number,n:number)=>v.setUint32(i,n,true);
  write(0,'RIFF');size(4,36+frames*4);write(8,'WAVEfmt ');size(16,16);
  word(20,1);word(22,2);size(24,rate);size(28,rate*4);word(32,4);word(34,16);
  write(36,'data');size(40,frames*4);return header;
}
const processor=`
class Tape extends AudioWorkletProcessor{
  constructor(){
    super();this.n=0;this.block=new Int16Array(8192);this.running=true;
    this.port.onmessage=()=>{this.running=false;this.flush();this.port.postMessage(null)};
  }
  flush(){
    if(this.n){
      const block=this.block.slice(0,this.n);
      this.port.postMessage(block,[block.buffer]);this.n=0;
    }
  }
  process(inputs){
    if(!this.running)return false;
    const [l,r=l]=inputs[0];
    if(l)for(let i=0;i<l.length;i++){
      this.block[this.n++]=l[i]*32767;this.block[this.n++]=r[i]*32767;
      if(this.n===8192)this.flush();
    }
    return true;
  }
}
registerProcessor('polly-tape',Tape);`;
const modules=new WeakMap<BaseAudioContext,Promise<void>>();
async function install(ctx:BaseAudioContext){
  const url=URL.createObjectURL(new Blob([processor],{type:'text/javascript'}));
  try{await ctx.audioWorklet.addModule(url);}finally{URL.revokeObjectURL(url);}
}
export class Recorder {
  private chunks:ArrayBuffer[]=[];
  private frames=0;
  private node?:AudioWorkletNode|ScriptProcessorNode;
  private url='';
  take?:{audio:Blob;filename:string;title:string;seconds:number;stamp:number};
  private active=false;
  private finishing=false;
  private title='';
  private rate=48000;
  private serial=0;
  error='';
  constructor(private input?:AudioNode){}
  get recording(){return this.active;}
  get busy(){return this.finishing;}
  get ready(){return !!this.url;}
  get seconds(){return this.frames/this.rate;}
  private append(samples:Int16Array){
    const count=Math.min(samples.length/2,Math.min(180*this.rate,8640000)-this.frames);
    if(count>0){
      // Worklet messages already own their transferred blocks.
      this.chunks.push(samples.buffer instanceof ArrayBuffer&&samples.byteOffset===0&&samples.buffer.byteLength===count*4?
        samples.buffer:samples.slice(0,count*2).buffer);
      this.frames+=count;
    }
    if(this.frames>=Math.min(180*this.rate,8640000))this.stop();
  }
  async start(title:string){
    if(this.active||this.finishing||!this.input)return;
    const ctx=this.input.context,token=++this.serial;
    this.active=true;this.error='';this.frames=0;this.rate=ctx.sampleRate;
    this.chunks=[];this.title=title;
    try{
      let tap:AudioWorkletNode|ScriptProcessorNode;
      try{
        if(!ctx.audioWorklet)throw Error();
        if(!modules.has(ctx))modules.set(ctx,install(ctx));
        await modules.get(ctx);
        if(this.serial!==token)return;
        const node=new AudioWorkletNode(ctx,'polly-tape',{channelCount:2,channelCountMode:'explicit'});
        node.port.onmessage=({data})=>{
          if(this.serial!==token)return;
          if(data===null)this.finish();else this.append(data);
        };
        node.onprocessorerror=()=>{this.error='Recording interrupted';this.finish();};
        tap=node;
      }catch{
        if(token!==this.serial)return;
        // Older local-file browsers without worklets.
        const node=ctx.createScriptProcessor(4096,2,2);
        node.onaudioprocess=({inputBuffer:b})=>{
          if(!this.active||token!==this.serial)return;
          const y=new Int16Array(2*b.length);
          for(let c=0;c<2;c++){
            const x=b.getChannelData(c);
            for(let i=0;i<x.length;i++)y[i*2+c]=x[i]*32767;
          }
          this.append(y);
        };
        tap=node;
      }
      this.node=tap;this.input.connect(tap);tap.connect(ctx.destination);
    }catch{this.error='Recording unavailable';this.finish();}
  }
  stop(){
    if(!this.active)return;
    this.active=false;this.finishing=true;
    if(this.node&&'port' in this.node){
      const token=this.serial;
      this.node.port.postMessage('stop');
      setTimeout(()=>{if(this.serial===token)this.finish();},600);
    }else this.finish();
  }
  private finish(){
    this.serial++;this.active=this.finishing=false;
    if(this.node){
      if('port' in this.node)this.node.port.close();
      else this.node.onaudioprocess=null;
      this.input?.disconnect(this.node);this.node.disconnect();this.node=undefined;
    }
    if(this.frames&&this.chunks.length){
      // Avoid an abrupt click when stopping mid-note.
      for(const [index,sign] of [[0,1],[this.chunks.length-1,-1]]){
        const x=new Int16Array(this.chunks[index]),length=Math.min(256,x.length/4);
        for(let i=0;i<length;i++)for(let c=0;c<2;c++)
          x[sign>0?2*i+c:x.length-2-2*i+c]*=i/length;
      }
      const blob=new Blob([wavHeader(this.frames,this.rate),...this.chunks],{type:'audio/wav'});
      URL.revokeObjectURL(this.url);this.url=URL.createObjectURL(blob);
      this.filename=this.title.replace(/[^a-z0-9_-]+/gi,'-').slice(0,75)+'-'+Date.now()+'.wav';
      this.take={audio:blob,filename:this.filename,title:this.title,seconds:this.seconds,stamp:Date.now()};
    }else if(!this.error)this.error='No audio captured';
    this.chunks=[];
  }
  async bounce(title:string,render:()=>Promise<Int16Array>){
    if(this.active||this.finishing)return;
    const token=++this.serial;
    this.finishing=true;this.error='';this.title=title;
    this.frames=0;this.rate=32000;
    try{
      const data=await render();
      if(token===this.serial)this.append(data);
    }catch{this.error='Full mix unavailable. Use REC.';}
    finally{if(token===this.serial)this.finish();}
  }
  private filename='';
  download(){
    if(!this.url)return;
    const a=document.createElement('a');a.href=this.url;a.download=this.filename;
    document.body.append(a);a.click();a.remove();
  }
  dispose(){this.chunks=[];this.finish();URL.revokeObjectURL(this.url);this.url='';}
}
