import type {Recorder} from './recorder.js';

type Tape={filename:string;title:string;audio:Blob;seconds:number;stamp:number};
// Resolve writes only after commit. A quota failure must leave the WAV available.
async function transact<T>(mode:IDBTransactionMode,op:(store:IDBObjectStore)=>IDBRequest<T>){
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('polly.sonoris.tapes',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('takes',{keyPath:'filename'});
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  try{
    return await new Promise<T>((resolve,reject)=>{
      const tx=db.transaction('takes',mode);
      tx.onabort=()=>reject(tx.error);
      const req=op(tx.objectStore('takes'));
      tx.oncomplete=()=>resolve(req.result);
    });
  }finally{db.close();}
}

export function installTapes(host:HTMLElement,rec:Recorder,pause:()=>void){
  const modal=document.createElement('dialog');
  modal.id='tapes';
  modal.innerHTML=`<style>
    #tapes{background:#130f22;color:#fff3da;border:2px solid #f45688;width:min(76vw,680px);font:bold clamp(12px,1.5vw,16px) monospace}
    #tapes::backdrop{background:#050314cd}
    #tapes section{display:flex;gap:.6em;align-items:center;padding:.5em 0;border-bottom:1px solid #593650}
    #tapes section span{flex:1;overflow-wrap:anywhere}
    #tapes audio{width:100%;height:36px;margin:.6em 0}
    #tapes output{font:inherit;margin:.5em 0}
    #tapes a{color:#ffd174}
  </style><section><span>SONORIS / MASTER TAPES</span><button id="keepTape">SAVE LAST TAKE</button><button id="exitTape">BACK</button></section>
  <output role="status"></output><audio controls></audio><div></div>`;
  host.append(modal);
  const player=modal.querySelector('audio')!,list=modal.querySelector('div')!;
  const message=modal.querySelector('output')!,keep=modal.querySelector<HTMLButtonElement>('#keepTape')!;
  let urls:string[]=[],revision=0;
  function clear(){
    revision++;player.pause();player.removeAttribute('src');player.load();
    urls.forEach(url=>URL.revokeObjectURL(url));urls=[];list.replaceChildren();
  }
  function failed(){message.textContent='Storage unavailable or full. Use ↓ WAV to keep your recording.';}
  async function refresh(saved=false){
    clear();
    const token=revision;
    const rows:Tape[]=await transact('readonly',s=>s.getAll());
    if(token!==revision)return;
    const last=rec.take;
    keep.disabled=!last||rows.some(r=>r.filename===last.filename);
    message.textContent=saved?'Saved on this device.':last&&!keep.disabled?'Ready to save • '+last.title:'Exact audio on this device • REC then STOP to make a new take.';
    for(const row of rows.sort((a,b)=>b.stamp-a.stamp)){
      const item=document.createElement('section'),title=document.createElement('span');
      const play=document.createElement('button'),del=document.createElement('button'),link=document.createElement('a');
      const url=URL.createObjectURL(row.audio);urls.push(url);
      title.textContent=row.title+' • '+row.seconds.toFixed(1)+'s • '+new Date(row.stamp).toLocaleString();
      play.textContent='▶';play.setAttribute('aria-label','Replay '+row.title);
      play.onclick=()=>{player.src=url;message.textContent=row.title;void player.play().catch(()=>{});};
      link.href=url;link.download=row.filename;link.textContent='↓ WAV';
      del.textContent='Delete';
      del.onclick=()=>{
        if(del.textContent!=='Confirm'){del.textContent='Confirm';return;}
        void transact('readwrite',s=>s.delete(row.filename)).then(()=>refresh()).catch(failed);
      };
      item.append(play,title,link,del);list.append(item);
    }
  }
  keep.onclick=()=>{
    const take=rec.take;if(!take)return;
    keep.disabled=true;
    void transact('readwrite',s=>s.put(take)).then(()=>refresh(true)).catch(()=>{keep.disabled=false;failed();});
  };
  modal.querySelector<HTMLButtonElement>('#exitTape')!.onclick=()=>modal.close();
  modal.onclose=clear;
  return {
    open(){
      pause();modal.showModal();keep.disabled=true;message.textContent='Opening tapes…';
      void refresh().catch(failed);
    },
    close(){if(modal.open){clear();modal.close();}}
  };
}
