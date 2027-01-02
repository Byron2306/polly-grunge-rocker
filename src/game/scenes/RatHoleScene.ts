import {access,inputMode,label,gameHints,customKeys} from '../../platform/access.js';
import {lesson,bandTip} from '../../sim/firstBlood.js';
import {instruction,pulseWindow} from '../../sim/coach.js';
import {reduced} from "../../render/contact.js";
import {layout} from '../../render/livingWorld.js';
import {gigs as sides} from '../../sim/bSides.js';
import {sizeLabel,tintLabel} from '../../render/textStyle.js';
import {cueFloor} from '../../render/ringside.js';
import {VenueLoader,venueFor} from '../venues.js';
import {foeLabel} from '../../sim/foes.js';
import {punkStep,stops,dialogue} from '../../sim/punk.js';
import {gigStep,gallop,spotY} from '../../sim/visitors.js';
import {encore,clubStep,groove} from '../../sim/club.js';
import {installShow} from '../show.js';
import {readiness} from '../../sim/duo.js';
import { asset } from '../../platform/asset.js';
import { installRehearsal } from '../../music/rehearsal.js';
import { FixedStepClock } from '../../sim/fixedStep.js';
import { createWorld, stepWorld } from '../../sim/world.js';
import { createRatHoleEncounter, updateEncounter } from '../../sim/encounters.js';
import { createPickup } from '../../sim/pickups.js';
import { blockDescriptors, cameraOffsetX } from '../../render/blockRenderer.js';
import { ActorPresenter } from '../../render/actorPresenter.js';
import { debugGeometryDescriptors, toggleDebugGeometry, type DebugGeometryMode } from '../../render/debugGeometry.js';
import { spriteSheetsForManifest } from '../../render/spriteManifest.js';
import { RAT_HOLE_LAYERS, ratHoleLayerScreenX } from '../../render/ratHoleProductionBackdrop.js';
import { ImpactLayer } from '../../render/impact.js';
import { sheets } from '../../render/motion.js';
import { isDebugTogglePressed, readKeyboardIntent } from '../../input/keyboard.js';
import { TouchController, mergePlayerIntents } from '../../input/touch.js';
import { installTouchControls } from '../../input/touchUi.js';
import { isGameplayInputBlocked } from '../../platform/mobileShell.js';

import {capitalStep} from '../../sim/capital.js';
import {capitalHud} from '../../render/capital.js';
import {meridianStep} from '../../sim/meridian.js';
import {meridianHud} from '../../render/meridian.js';
import {winterStep} from '../../sim/frost.js';
import {frostHud} from '../../render/frost.js';
import {deathStep} from '../../sim/ossuary.js';
import {ossuaryHud} from '../../render/ossuary.js';
import {rideStep,yards} from '../../sim/rust.js';
import {rideArt,banner as rustBanner} from '../../render/rust.js';
import {PassageArt} from '../../render/passage.js';
import {startPassage} from '../../sim/passage.js';
import {glamStep,venues,stars,lines} from '../../sim/glam.js';
import {watchGraphics} from '../../platform/graphicsRecovery.js';
import {HudLabel} from '../../render/textStyle.js';
interface SceneRuntime { lesson:any; tip:any; padUI?:HTMLElement|null; lost?:boolean; hudLabels?:HudLabel[]; loader:VenueLoader; panorama?:any; bikes?:any[]; health:any; frostChoice?:boolean; chain:any; meter:any; passageArt:PassageArt; bandText:any; venue:any; show:ReturnType<typeof installShow>; taps:Set<string>; status:any; guide:any; fx:ImpactLayer; rehearsal:ReturnType<typeof installRehearsal>; world:ReturnType<typeof createWorld>; encounter:ReturnType<typeof createRatHoleEncounter>; clock:FixedStepClock; currentKeys:Set<string>; previousKeys:Set<string>; touchController:TouchController; disposeTouch:()=>void; graphics:any; text:any; hpText:any; moveText:any; presenter:ActorPresenter; debugMode:DebugGeometryMode; layers:any[]; }
function runtime(scene:any):SceneRuntime { return scene.__pollyRuntime as SceneRuntime; }
function isMoveStage(stage:string):boolean { return stage==='MOVE1'||stage==='MOVE2'; }
function render(scene:any):void {const r=runtime(scene),g=r.graphics,w=r.world,c=w.club,offset=c.inside?0:cameraOffsetX(w.polly.position.x);g.clear();r.passageArt.draw(w.passage);r.venue.setVisible(c.inside);const depth=w.punk?.rust?.ride?9700:-400;if(r.venue.depth!==depth)r.venue.setDepth(depth);
const stage=layout(w);
const rust=w.punk?.rust;
rideArt(scene,r);
if(r.frostChoice){
  r.chain.setOrigin(0).setPosition(321,17);r.meter.setOrigin(0).setPosition(321,45).setColor('#8bffe0');
  r.frostChoice=false;
}
if(w.punk){
  const id=venueFor(w),frame=rust?[0,1,2,1,3][w.punk.room]:w.punk.room;
  if(r.venue.texture.key!==id||Number(r.venue.frame.name)!==frame){
    r.venue.setTexture(id,frame).setDisplaySize(960,540);
  }
}
if(rust){
  if(w.punk!.room===2&&w.punk!.amp&&!w.passage){
    g.fillStyle(0x080916,.63);g.fillRect(0,395,960,50);
    g.lineStyle(4,0xfbbd44,.61);
    for(let i=0;i<17;i++){
      const x=62*i-w.elapsedMs*.083%62;
      g.lineBetween(x,420,x+15,403);g.lineBetween(x,420,x+15,437);
    }
  }
}else if(!w.punk&&c.inside&&r.venue.texture?.key!==(w.glam?'glam'+w.glam.room:'club')){
  r.venue.setTexture?.(w.glam?'glam'+w.glam.room:'club');r.venue.setScale?.(1);
}
if(c.inside&&!rust?.ride){
  const pan=reduced()?0:Math.max(-1,Math.min(1,(w.polly.position.x-480)/420));
  r.venue.setDisplaySize(984,stage.height).setPosition(-12-12*pan,540-stage.height);
}
for(let i=0;i<r.layers.length;i++){const def=RAT_HOLE_LAYERS[i];const sx=ratHoleLayerScreenX(def,offset);r.layers[i].setVisible(!c.inside&&sx<960&&sx+def.width>0);r.layers[i].setPosition?.(sx,0);}const music=r.rehearsal.performance(w.elapsedMs);const actors=[w.polly,...w.enemies].sort((a,b)=>a.position.y-b.position.y);r.presenter.removeMissing(actors.map(a=>a.id));const fallbackIds=new Set<string>();for(const actor of actors)if(r.presenter.syncActor(actor,offset,music,c.finished,stage.wet&&!rust?.ride,stage.hue).fallback)fallbackIds.add(actor.id);for(const b of blockDescriptors(w).filter(b=>fallbackIds.has(b.id)).sort((a,b)=>a.depth-b.depth)){const sx=b.x-offset,sy=b.y;g.fillStyle(0x000000,.35);g.fillEllipse(sx-20,sy-8,40,12);g.fillStyle(b.color,1);g.fillRect(sx-b.width/2,sy-b.height,b.width,b.height);g.fillStyle(0x111111,1);g.fillRect(sx-24,sy-b.height-12,48,6);g.fillStyle(0x7bd36d,1);g.fillRect(sx-24,sy-b.height-12,48*(Math.max(0,b.hp)/b.maxHp),6);}r.fx.draw(w,offset,music);if(r.debugMode==='GEOMETRY')for(const d of debugGeometryDescriptors(w)){const color=d.kind==='BODY'?0x55ccff:d.kind==='HURT'?0x66ff88:0xffee55;g.lineStyle(d.kind==='ATTACK'?3:2,color,.95);g.strokeRect(d.x-offset,d.y,d.width,d.height);}g.fillStyle(0x100a19,.93);g.fillRect(12,12,288,62);
r.guide.setVisible(!w.passage);
const f=w.polly.performance;
const teaching=w.polly.guided&&!w.gig&&!w.glam&&!w.punk&&!c.encore&&!c.finished&&!w.passage;
const mobile=!!r.padUI&&!inputMode.pad;
const advice=w.polly.guided?instruction(w,mobile):'';
const lessonOn=teaching&&!c.delay&&!w.sliceComplete;
r.lesson.setVisible(!!lessonOn);
r.tip.setVisible(!!lessonOn);
if(lessonOn){
  const warning=advice==='DANGER'||advice==='STEP ASIDE'||advice.includes('DODGE');
  const queued=advice.startsWith('QUEUED');
  const message=lesson(w,r.encounter,mobile,advice);
  const lead=!mobile&&message.startsWith('MOVE RIGHT  /  D')?
    (inputMode.pad?'LEFT STICK  /  MOVE RIGHT':label('KeyD')+' OR →  /  MOVE RIGHT'):gameHints(message);
  const accent=warning?0xff5786:queued?0x85ffdb:0xffcc52;
  g.fillStyle(0x10091a,.96);g.fillRoundedRect(306,137,348,58,6);
  g.fillStyle(accent);g.fillRect(306,137,5,58);
  tintLabel(sizeLabel(r.lesson,Math.min(20,Math.floor(523/lead.length))).setText(lead),warning?'#ff94a6':queued?'#85ffdb':'#ffda75');
  r.tip.setText(gameHints(warning?(advice==='STEP ASIDE'?'Leave the marked lane':advice==='DANGER'?'Move out of the lane':'Then hit back for a counter'):bandTip(w,r.encounter,mobile)));
}
const timing=readiness(w.polly);
if(r.padUI){
  const state=r.padUI.dataset;
  const attack=rust?.ride?'ready':w.polly.buffered||w.polly.queuedLight?'queued':timing.canQueue?'queue':timing.left?'wait':'ready';
  const dodge=f?.ready&&!rust?.ride?'wait':'ready';
  if(state.attack!==attack)state.attack=attack;
  if(state.dodge!==dodge)state.dodge=dodge;
}
const hud=!(w.punk?.prog&&w.punk.room===1)&&!((w.punk?.death||w.punk?.winter)&&w.punk.room===2)&&!!f&&!w.gig&&!w.passage&&!c.finished&&w.polly.hp>0;
r.chain.setVisible(hud);r.meter.setVisible(hud);
if(hud&&f){
  const tag=teaching?(f.counter?'COUNTER READY':f.notice&&!f.lights?f.verdict:
    f.lights===2?'2 / 3   FINISH':f.lights===1?'1 / 3   CONNECTED':w.songMs===undefined?'FREE TIME':'BEAT BONUS'):w.polly.guided?(f.notice?f.verdict:mobile?'LIGHT LIGHT HEAVY':'J   →   J   →   K'):f.counter?'COUNTER   J / K':f.notice?f.verdict:'JJJ SWEEP  /  JJK SMASH';
  const badge=f.hits&&(f.notice||f.counter)?f.hits+'×  ':'';
  const cooldown=(ms:number)=>ms?(Math.ceil(ms/100)/10).toFixed(1)+'s':'READY';
  g.fillStyle(0x100a19,.92);g.fillRoundedRect(310,12,222,55,5);
  g.fillStyle(f.counter?0x77ffdc:0xffbd54);g.fillRect(310,12,3,55);
  tintLabel(r.chain.setText(badge+tag),f.counter?'#7bffe5':'#ffdb78');
  r.meter.setText(w.polly.guided?(f.ready?'DODGE RECHARGING':mobile?'DODGE READY':'SPACE TO DODGE'):(mobile?'DODGE':'SPACE')+' '+cooldown(f.ready)+'  '+(w.jax.enabled?'BAND '+cooldown(f.lock):'SOLO'));
  const clock=w.polly.guided?r.rehearsal.clockMs():undefined;
  if(clock!==undefined){
    const pulse=pulseWindow(clock);
    g.fillStyle(0x423246);g.fillRect(321,36,200,5);
    g.fillStyle(pulse.on?0x6afada:0x398777);g.fillRect(376,36,90,5);
    g.fillStyle(0xffdc76);g.fillRect(419+pulse.delta/625*200,33,5,11);
  }else{
    g.fillStyle(0x443447);g.fillRect(321,37,200,3);
    g.fillStyle(0xff5582);g.fillRect(321,37,200*f.window/1320,3);
  }
}
if(w.passage){
  r.health.setVisible(false);g.clear();r.moveText.setVisible(false);
  g.fillStyle(0x140b1d,.9);g.fillRoundedRect(12,12,282,60,4);
  g.fillStyle(0xffbe59);g.fillRect(12,12,4,60);
  r.text.setText(w.passage.crossed?'SOUNDCHECK':'ROOM CLEAR');
  r.hpText.setText(w.passage.crossed?'TAKE YOUR PLACES':'FOLLOW THE BAND  >>>');
  r.status.setText('');r.bandText.setText('');return;
}
g.fillStyle(0xe93875);g.fillRect(12,12,5,62);
g.fillStyle(0x493040);g.fillRect(26,41,212,9);
const hp=Math.max(0,w.polly.hp),max=w.polly.maxHp;
g.fillStyle(hp<=max*.25?0xff973d:0xff4275);g.fillRect(26,41,212*hp/max,9);
g.fillStyle(0x100a19);
for(let i=1;i<max;i++)g.fillRect(26+Math.floor(i*212/max),41,2,9);
r.health.setText(Math.ceil(hp)+'/'+max).setVisible(true);
const wave=r.encounter.stage==='E3'||w.sliceComplete?3:['E2','MOVE2'].includes(r.encounter.stage)?2:1;
r.text.setText('RAT HOLE    /    WAVE '+wave+' of 3');
r.hpText.setText(w.polly.hp<=0?'G GARAGE    R RETRY':w.flash&&w.flash.until>w.elapsedMs?w.flash.text:r.debugMode==='GEOMETRY'?w.polly.state+'   '+r.encounter.stage+'   COMBO '+w.polly.comboIndex:
  w.polly.heldPickupId?(r.padUI?'ARMED   /   USE TO DROP':'ARMED   /   L TO DROP'):document.body.classList.contains('touch-capable')?'LIGHT ×3  /  LIGHT ×2 + HEAVY':'J HIT  K SMASH  L USE  G GARAGE');
if(teaching&&!c.inside&&w.polly.hp&&!w.polly.heldPickupId&&(!w.flash||w.flash.until<=w.elapsedMs)){
  r.hpText.setText(isMoveStage(r.encounter.stage)?'WAVE CLEAR  /  KEEP RIGHT':
    wave===1?'01  FIRST BLOOD':wave===2?'02  DODGE & COUNTER':'03  CROWD CONTROL');
}
const p=w.polly,j=w.jax;
const st=c.stage;
const clash=st.duelUntil>w.elapsedMs?st.duelName.toUpperCase()+'  /  '+(w.lineup.drums.id==='blitz'?'PIT SHIELD':'LANE SHATTER'):
  st.finishBy>w.elapsedMs?'RIVALRY • LAND K  '+((st.finishBy-w.elapsedMs)/1000).toFixed(1)+'s':'';
const pending=p.attack?.finisher?'J '+p.attack.finisher:p.buffered??(p.queuedLight?'J':'');
const remaining=timing.left>0?' '+(Math.ceil(timing.left/10)/100).toFixed(2)+'s':'';
const member=w.lineup.drums;
const support=j.enabled&&member.id!=='jax'?member.move:j.enabled?(j.target?'STUN':j.ready>w.elapsedMs?'STUN '+((j.ready-w.elapsedMs)/1000).toFixed(1)+'s':'STUN READY'):'SOLO';
const cue=(gun:typeof c.attacks.jax)=>{
  if(gun.shot&&!gun.shot.hit)return 'FIRE';
  return gun.ready>w.elapsedMs?((gun.ready-w.elapsedMs)/1000).toFixed(1)+'s':'READY';
};
r.bandText.setVisible(j.enabled);
if(j.enabled){
  g.fillStyle(0x100915,.93);g.fillRect(12,103,288,26);g.fillStyle(0xffc45a);g.fillRect(12,103,5,26);
  const {jax,bass}=c.attacks;
  r.bandText.setText(c.finished&&c.bass&&!c.encore?w.lineup.rhythm.toUpperCase()+'  '+c.stage.guitarHits+' HITS   FINN  '+c.stage.interrupts+' BREAKS':c.finished?member.name+'  '+jax.hits+' HITS  '+Number(jax.damage.toFixed(2))+' DMG  '+jax.kills+' KO':
    member.name+' '+cue(jax)+(c.bass?'   /   BASS '+cue(bass):'   /   DRUM STRIKE'));
}
g.fillStyle(0x100915,.93);g.fillRect(12,74,288,29);
const color=timing.canQueue?0xffcd53:timing.left>0?0xff649d:0x77f6ce;
r.status.setText((pending?'QUEUED '+pending:timing.canQueue?'QUEUE':timing.phase)+remaining+'  /  '+support);
if(p.guided&&!w.gig&&!c.finished&&p.hp>0){
  const ms=r.rehearsal.clockMs();
  if(ms!==undefined){

    r.status.setText('GREEN = BONUS   /   HIT ANYTIME');
  }else r.status.setText('FREE TIME   /   HIT ANYTIME');
}
g.fillStyle(color);g.fillRect(12,74,5,25);if(!p.guided)g.fillRect(12,99,288*timing.progress,4);
const x=Math.max(72,Math.min(888,p.position.x-offset)),y=Math.max(cueFloor(w)+10,p.position.y-155);
if(lessonOn&&p.hp>0){
  const label=advice.includes('DODGE')||advice==='DANGER'||advice==='STEP ASIDE'?'IN THE RED  /  EVADE':pending?'QUEUED  /  WAIT':timing.canQueue?'GOLD  /  TAP NEXT':timing.left?'RECOVERING':'READY  /  HIT ANYTIME';
  tintLabel(r.status.setText(label),pending?'#85ffdb':timing.canQueue?'#ffce54':timing.left?'#ff93aa':'#85ffdb');
  g.fillStyle(color);g.fillRect(12,99,288*timing.progress,4);
}else tintLabel(r.status,'#8cffdf');
if(w.gig||p.guided&&!advice||lessonOn&&!c.inside&&!p.engaged&&wave===1){r.guide.setVisible(false);}else{
g.fillStyle(0x120a18,.93);g.fillRoundedRect(x-67,y-22,134,27,4);
g.fillStyle(0x4d3549);g.fillRect(x-63,y-2,126,4);
g.fillStyle(color);g.fillRect(x-63,y-2,126*timing.progress,4);
r.guide.setPosition(x,y-19).setText(gameHints(advice)||(pending?'QUEUED '+pending:timing.left>0?(timing.canQueue?'QUEUE':timing.phase)+remaining:f?.dodge?'DODGE':f?.counter?'COUNTER NOW':r.rehearsal.prompts(90)||timing.phase));
tintLabel(r.guide,advice.includes('DODGE')||advice==='DANGER'?'#ff8c77':r.guide.text.includes('NOW')?'#74ffe2':timing.canQueue?'#ffce54':'#fff7d4');}
if(c.inside){
  if(w.punk){
    const a=w.punk,enemy=w.enemies.find(x=>x.hp>0);
    r.text.setText(rust?'RUST '+(a.room+1)+'/5  '+yards[a.room]:a.side?'BENEFIT   /   ALL AGES':'PUNK  '+(a.room+1)+'/3   '+stops[a.room]);
    r.hpText.setText(clash||(w.flash&&w.flash.until>w.elapsedMs?w.flash.text:a.practice?'PRACTICE   /   B MAP':'J HIT   K SMASH   B MAP'));
    if(enemy&&timing.left<=0)r.status.setText(foeLabel(enemy,enemy.boss?(rust?'AXEL CHAINS':'RATCHET'):'CREW')+'   '+Math.ceil(enemy.hp)+' HP'+(enemy.boss&&enemy.hp<=enemy.maxHp/2?'  FURY':''));
    if(a.secret!==undefined){
      const gig=sides[a.secret];
      r.text.setText(gig.name.toUpperCase()+(a.practice?' • DEMO':''));
      const who=gig.speaker.toUpperCase()+' / ';
      const hint=c.finished?who+gig.outro+'   / TAP':
        p.hp<=0?'KO   •   TAP / R TO RETRY   •   B MAP':c.delay?(c.delay>3950?gig.intro:gig.call):
        !a.pollyHit&&enemy&&enemy.hp<=1?'POLLY  •  MOVE IN AND LAND A HIT':a.interrupt>w.elapsedMs?who+gig.turn:gig.tip;
      const y=typeof window!=='undefined'&&Math.min(window.innerHeight,window.innerWidth*9/16)<480?195:143;
      g.fillStyle(0x120e19,.92);g.fillRoundedRect(90,y,780,39,5);
      tintLabel(sizeLabel(r.moveText.setOrigin(.5,0).setPosition(480,y+10),16),'#ffce55').setText(hint).setVisible(true);
      return;
    }
    if(a.capital){capitalHud(w,r);return;}
    if(a.prog){meridianHud(w,r);return;}
    if(a.winter){frostHud(w,r);return;}
    if(a.death){ossuaryHud(w,r);return;}
    if(rust?.ride){
      g.fillStyle(0x100915);g.fillRect(12,99,288,5);
      rideArt(scene,r,rust);
    }
    if(rust&&a.room!==4&&a.amp&&!c.finished&&!rust.ride){
      g.fillStyle(0x141221);g.fillRect(452,356,66,68);
      g.fillStyle(0xb84722);g.fillRect(456,360,58,60);
      g.lineStyle(3,0xffcf53);g.strokeRect(456,360,58,60);
      for(let row=0;row<2;row++)for(let i=0;i<6;i++){
        const x=458+i*9,y=364+row*42;
        g.lineBetween(x,y+8,x+6,y);
      }
      g.fillStyle(0xffdf5e);g.fillTriangle(485,376,472,401,498,401);
      g.fillStyle(0x231528);g.fillRect(483,385,4,8);g.fillRect(483,395,4,3);
    }else if(a.amp&&!c.finished&&!rust?.ride){
      g.fillStyle(0x120f19,.98);g.fillRoundedRect(461,371,48,53,4);
      g.lineStyle(2,0xffbf42);g.strokeRect(463,373,44,49);
      g.strokeCircle(485,401,15);g.strokeCircle(485,401,9);
      for(let i=0;i<5;i++){g.fillStyle(i?0xffcb64:0xff3355);g.fillRect(468+i*8,378,4,4);}
    }
    if(a.lane&&!c.finished){
      if(rust&&enemy?.boss){
        const reach=a.blast?960:85+Math.sin(w.elapsedMs*.018)*16;
        for(let i=0;i<reach;i+=19){
          const x=enemy.position.x+enemy.facing*i,y=a.lane-36+Math.sin(i*.04+w.elapsedMs*.023)*7;
          g.lineStyle(3,0x181021);g.strokeEllipse(x,y,25,12);
          g.lineStyle(2,0xf7d49c);g.strokeEllipse(x,y,22,i%2?10:5);
        }
      }
      g.fillStyle(0xff364a,a.blast?.34:.16);g.fillRect(0,a.lane-30,960,60);
      g.lineStyle(3,0xffcc4e);g.strokeRect(0,a.lane-30,960,60);
      for(let i=0;i<15;i++){
        const x=(i*70+960-w.elapsedMs*.42%70)%960;
        g.lineBetween(x+16,a.lane-14,x,a.lane);g.lineBetween(x,a.lane,x+16,a.lane+14);
      }
    }
    const hint=rust?rustBanner(w):c.finished?(a.side?'JAX / That kit’s theirs.':'JAX / Doors open. Nobody pays tonight!')+'   TAP / ENTER FOR MAP':
      !p.hp?'KO   •   TAP / R TO RETRY   •   B MAP':
      c.delay?dialogue[a.side?3:a.room]:a.interrupt>w.elapsedMs?'FEEDBACK!   RUSH CUT':
      a.lane?'MOVE OFF RED   /   LAND K TO CUT THE RUSH':a.amp?'SMASH THE GOLD AMP WITH K   /   +2 HP & STAGGER':
      a.room?'DODGE THE PIT OR INTERRUPT WITH A HEAVY':'SIDESTEP CHARGES   /   STRIKE ON RECOVERY';
    const banner=typeof window!=='undefined'&&Math.min(window.innerHeight,window.innerWidth*9/16)<480?195:143;
    g.fillStyle(0x120e19,.92);g.fillRoundedRect(90,banner,780,39,5);
    tintLabel(sizeLabel(r.moveText.setOrigin(.5,0).setPosition(480,banner+10),rust?15:16),a.lane?'#ffce55':'#a2ffde').setText(hint).setVisible(true);
    return;
  }
  if(w.glam){
    const a=w.glam,foe=w.enemies.find(e=>e.hp>0)??w.enemies[0],rage=foe?.boss&&foe.hp<=19;
    const width=rage?36:26,real=a.locked,blast=a.left>w.elapsedMs;
    const tint=blast?0xff3c7f:real?0x8bfffa:a.guard?0xffcb58:0xff6ab0;
    r.text.setText('GLAM  '+(a.room+1)+'/3   '+venues[a.room]);
    r.hpText.setText(w.flash&&w.flash.until>w.elapsedMs?w.flash.text:'J HIT   K SMASH   B EXIT');
    if(clash)r.hpText.setText(clash);
    if(!c.delay&&foe){
      if(!foe.boss){g.fillStyle(0x180f24,.94);g.fillRoundedRect(310,72,222,40,6);
      g.fillStyle(0x56324c);g.fillRect(332,96,172,7);
      g.fillStyle(tint);g.fillRect(332,96,172*foe.hp/foe.maxHp,7); }
      r.status.setText(foeLabel(foe,stars[a.room])+'  '+Math.ceil(foe.hp)+' HP'+(rage?'  RAGE':''));
      for(let i=0;i<4;i++){g.fillStyle(i===Math.floor(a.phase/625)?tint:0x56324c);g.fillRect(foe.boss?543+i*20:332+i*44,foe.boss?38:80,foe.boss?16:39,11);}
      if(real||blast){
        g.fillStyle(tint,blast?.32:.16);g.fillRect(0,a.lane-width,960,width*2);
        g.lineStyle(3,tint,1);g.strokeRect(0,a.lane-width,960,width*2);
        if(blast)for(let i=0;i<35;i++){const x=i*28;g.fillStyle(0xffaa69,.65);g.fillRect(x,a.lane-3,16,6);}
      }else if(foe.hp>0&&a.phase>=940){
        g.lineStyle(4,tint,1);g.strokeEllipse(foe.position.x,foe.position.y,104,23);
      }
    }
    if(c.finished||blast){
      const time=w.elapsedMs;
      for(let i=0;i<65;i++){
        const y=(time*(.09+i%7*.016)+i*107)%545;
        const x=(i*163+Math.sin(time*.003+i)*24+960)%960;
        g.fillStyle([0xffca52,0xff3981,0x58fffa][i%3],.88);
        g.fillRect(x,y,3+4*Math.abs(Math.sin(i+time*.01)),4);
      }
    }
    const hint=c.finished?'SUPPORT SLOT WON!   •   TAP / ENTER TO LEAVE   •   R REPLAY':
      p.hp<=0?'KO   •   TAP / R TO RETRY THIS ROOM   •   B EXIT':
      c.delay?lines[a.room]:!foe?.hp?'CLEAR THE CREW':blast?'DOWNBEAT!':
      a.flash>w.elapsedMs?'COUNTERED!':real?'DODGE  '+(a.lane<422?'↓':'↑')+'   LEAVE THE STRIPE':
      p.guided&&a.room===1&&a.phase>=900&&a.phase<1190&&w.enemies[0]?.hp?'GUARD COMING   •   HOLD FIRE':a.guard?'GOLD GUARD  •  STOP ATTACKING':a.phase>=1250?'PINK IS A FAKE  •  WAIT FOR CYAN':'OPEN  •  STRIKE!';
    g.fillStyle(0x13091e,.91);g.fillRoundedRect(87,145,786,38,6);
    tintLabel(sizeLabel(r.moveText.setOrigin(.5,0).setPosition(480,153),c.delay?16:19),c.delay||c.finished?'#fff2be':real?'#8bfffa':'#ffda85').setText(hint).setVisible(true);
    return;
  }
  tintLabel(r.moveText,'#fff7d4');
  if(w.gig){
    const a=w.gig,foe=w.enemies[0],x=270;
    const left=Math.max(0,Math.ceil((26500-a.time)/1000));
    r.text.setText(a.id.toUpperCase()+'   /   TRYOUT   '+left+'s');
    r.hpText.setText('B BACKSTAGE   /   RETRY ANY TIME');
    r.status.setText(a.id==='rook'?'CHARGES  '+a.count+' / 2':a.id==='sable'?'HOLD '+(a.hold/1000).toFixed(1)+'s    HITS '+a.count+'/2':'7 + 7 + 2    '+a.count+'/3');
    let hint='';
    if(a.id==='lux'){
      const y=spotY(a.count),gold=a.count%2===1,inside=Math.abs(p.position.y-y)<=24;
      r.status.setText('SPOTLIGHTS  '+a.count+' / 4');
      hint=inside?(gold?'K  /  SMASH!':'J  /  FLASH!'):(gold?'↓  GOLD  /  K':'↑  PINK  /  J');
      g.fillStyle(gold?0xffc64e:0xff47af,.23);g.fillRect(45,y-24,870,48);
      g.lineStyle(3,gold?0xffc64e:0xff47af,.95);g.strokeRect(45,y-24,870,48);
    }else if(a.id==='blitz'){
      r.status.setText('GALLOP  '+a.count+' / 4');
      hint=a.blocked?'WAIT FOR NEXT PASS':'J J    •    K    •    J';
      g.fillStyle(0x100b19,.95);g.fillRect(x-12,179,444,40);
      gallop.forEach((mark,i)=>{
        g.fillStyle(i<a.count?0xffffff:i===2?0xffbd43:0xaafa39,.8);
        g.fillRect(x+416*(mark-150)/2500,187,49,i===2?24:16);
      });
      g.fillStyle(0xff3677);g.fillRect(x+416*a.cursor/2500,178,5,40);
    }else if(a.id==='rook'){
      hint=foe?.state==='ATTACK'?'CHARGE!   K NOW':foe?'FACE RIGHT  /  WAIT FOR RED':'STOP TWO CHARGES WITH K';
      if(foe){
        g.lineStyle(3,foe.state==='ATTACK'?0xff3147:0xffc05b,1);
        g.strokeEllipse(foe.position.x,foe.position.y,95,20);
      }
    }else if(a.id==='sable'){
      hint='STAY IN THE STRIPE  /  LAND TWO HITS';
      g.fillStyle(0xcf67ff,.12);g.fillRect(0,391,960,58);
      g.lineStyle(2,0xd990ff,.85);g.strokeRect(0,391,960,58);
    }else{
      hint=a.blocked?'RESET ON THE NEXT BAR':'J     •     J     •     K';
      g.fillStyle(0x140b1d,.95);g.fillRect(x-12,174,444,35);
      for(let i=0;i<16;i++){
        const key=i===0||i===7||i===14;
        g.fillStyle(key?0xffc752:0x56354f);g.fillRect(x+i*26,183,23,key?18:10);
      }
      g.fillStyle(0x6cffe3);g.fillRect(x+416*a.cursor/2500,175,5,34);
    }
    if(a.time<a.flash)hint=a.feedback;
    if(a.time<1500)hint='GET READY  /  '+a.id.toUpperCase();
    sizeLabel(r.moveText.setOrigin(.5,0).setPosition(480,137),19).setText(hint).setVisible(true);
    return;
  }
  const boss=w.enemies.find(e=>e.boss);
  r.text.setText(boss?'BOUNCER   '+Number(boss.hp.toFixed(1))+' / '+boss.maxHp+(boss.hp<=boss.maxHp/2?'   RAGE':''):(c.encore?'POLLY   /   ENCORE   ':'POLLY   /   CLUB   ')+Math.max(1,c.round+(c.delay?1:0))+' of '+(w.jax.enabled&&!c.encore?4:3));
  if(c.bass)r.hpText.setText((w.elapsedMs<c.healUntil?'BASS +1 HP':'GROOVE '+c.groove+'/4')+'   /   ON BEAT COUNTS DOUBLE');
  const msg=c.finished?(c.encore?'ENCORE CLEARED  /  R TO REPLAY':(c.bass?'B OR TAP • BACKSTAGE     E • ENCORE':'CLUB CLEARED  /  E OR TAP FOR ENCORE')):
    c.encore&&c.delay?['ENCORE  /  DOUBLE CHARGE','ENCORE  /  FOUR AGAINST THE BAND','BOUNCER REMATCH  /  BODYGUARDS'][c.round]:
    !c.delay?'':c.bass&&c.round===1?'DEX JOINS  /  4 GROOVE HEALS 1 HP':
    c.bass&&c.round===2?'VIX JOINS  /  RHYTHM GUITAR':
    c.bass&&c.round===3?'FINN JOINS  /  FULL BAND FINALE':c.round===0?'THE RAT HOLE  /  INSIDE':
    c.round===1?(c.bass?'BASS JOINS  /  4 GROOVE HEALS 1 HP':'ROUND TWO'):'THE BOUNCER  /  FASTER AT HALF HEALTH';
  if(c.bass&&!c.encore&&!c.finished&&!c.delay){
    const s=c.stage;
    const cue=s.bonus>w.elapsedMs?'SHIELD!':s.answer>w.elapsedMs?'CALL! K '+((s.answer-w.elapsedMs)/1000).toFixed(1)+'s':'RIFF J + J  '+s.lights+'/2';
    r.hpText.setText('GROOVE '+c.groove+'/4   •   '+cue);
  }
  if(w.flash&&w.flash.until>w.elapsedMs)r.hpText.setText(w.flash.text);
  if(clash)r.hpText.setText(clash);
  if(w.polly.hp<=0)r.hpText.setText('G GARAGE    R RETRY');
  sizeLabel(r.moveText.setOrigin(.5,0).setPosition(480,139),21).setText(msg).setVisible(!!msg);
  if(w.polly.state==='KO'){r.text.setText('KO  /  TAP OR PRESS R TO RETRY');r.moveText.setVisible(false);}
  return;
}
r.moveText.setText(isMoveStage(r.encounter.stage)?'MOVE  >>>':'');r.moveText.setVisible(!teaching&&isMoveStage(r.encounter.stage));if(w.polly.state==='KO'){r.text.setText('KO  /  TAP OR PRESS R TO RETRY');r.moveText.setVisible(false);}else if(w.sliceComplete){r.text.setText('ENTERING THE RAT HOLE');r.moveText.setVisible(false);}}
function combatStep(scene:any,dt:number):void {const r=runtime(scene);if(isDebugTogglePressed(r.currentKeys,r.previousKeys)){r.debugMode=toggleDebugGeometry(r.debugMode);r.presenter.setDebugGeometry(r.debugMode==='GEOMETRY');}const keys=readKeyboardIntent(r.currentKeys,r.previousKeys);
if(inputMode.x&&keys.moveX===Math.sign(inputMode.x))keys.moveX=inputMode.x;
if(inputMode.y&&keys.moveY===Math.sign(inputMode.y))keys.moveY=inputMode.y;
const intent=mergePlayerIntents(keys,r.touchController.consumeIntent());intent.lightPressed ||= r.taps.has('KeyJ');
intent.heavyPressed ||= r.taps.has('KeyK');
intent.dodgePressed ||= r.taps.has('Space');
intent.interactPressed ||= r.taps.has('KeyL');
r.taps.clear();
if(!r.show.running()||r.show.entrance())return;
if(intent.interactPressed&&r.world.punk?.secret!==undefined&&r.world.club.delay)
  r.world.club.delay=dt;
if(!intent.interactPressed&&r.show.holdCard(dt)){r.previousKeys=new Set(r.currentKeys);return;}
r.world.songMs=r.rehearsal.clockMs();
r.world.playRate=r.world.songMs===undefined?1:r.rehearsal.rate();
if(isMoveStage(r.encounter.stage)&&intent.moveX>0)intent.sprint=true;const before=r.world.club.stage.duelUntil;
const last=r.world.polly.performance?.started??0;
const player=r.world.polly;
player.guided=r.show.pace()!=='classic'&&!r.world.gig;
const ride=r.world.punk?.rust;
if(ride?.ride&&!r.world.passage){
  r.world.elapsedMs+=dt;
  const score=ride.score,boost=ride.boost,damage=ride.hit;
  rideStep(r.world,intent,dt);
  if(r.world.polly.hp)r.fx.roadSound(ride.speed,damage!==ride.hit||score!==ride.score,intent.lightPressed||!!intent.dodgePressed);
  if(score!==ride.score)r.rehearsal.accent('duet');
  else if(!boost&&ride.boost)r.rehearsal.accent('kit');
  r.show.update('RIDE');r.previousKeys=new Set(r.currentKeys);return;
}
stepWorld(r.world,intent,dt);
if(r.world.club.stage.duelUntil>before)r.rehearsal.rivalry(r.world.lineup.drums.id,r.world.lineup.rhythm);
r.fx.capture(r.world);const w=r.world;
const timed=r.rehearsal.step(w.polly.attack,player.guided),f=w.polly.performance;
groove(w,!!timed);
if(timed&&f){
  r.show.beatBonus();
  f.verdict='♪ '+f.verdict;
  w.polly.invulnerableMs=Math.max(w.polly.invulnerableMs,230);
}
if(f&&w.club.stage.duelUntil===before){
  if(f.started>last)r.rehearsal.accent(f.parts.length>1?'duet':'kit');
  else if(timed)r.rehearsal.accent('lead');
}
if(w.punk?.capital){
  const m=w.punk.capital,beforePhase=m.phase;
  capitalStep(w,intent,dt);
  if(beforePhase!==2&&m.phase===2)r.rehearsal.live.cutFeed();
  if(m.voice>=0){r.rehearsal.live.rally(m.voice);m.voice=-1;}
}else if(w.punk?.prog){
  const m=w.punk.prog,previous=m.notes;
  meridianStep(w,intent,dt);
  if(m.notes>previous)r.rehearsal.live.bell(previous);
  if(m.cue){r.rehearsal.answer(m.cue);m.cue='';}
}else if(w.punk?.winter){
  const frost=w.punk.winter,previous=frost.next;
  winterStep(w,intent,dt);
  if(frost.next!==previous)r.rehearsal.live.bell(previous);
  if(frost.cue){r.rehearsal.answer(frost.cue);frost.cue='';}
}else if(w.punk?.death){
  deathStep(w,intent,dt);
  const d=w.punk.death;
  if(d.cue){
    if(w.punk.room===2&&d.round===3)r.rehearsal.live.fourKnocks();
    else r.rehearsal.answer(d.cue);
    d.cue='';
  }
}else if(w.punk)punkStep(w,dt);
else if(w.glam)glamStep(w,dt);
else if(w.gig)gigStep(w,intent,dt,w.songMs);
else if(w.club.inside)clubStep(w,dt);
else{
  updateEncounter(w,r.encounter,dt);
  if(w.sliceComplete&&!w.passage&&w.polly.hp>0)startPassage(w,'club');
}
r.show.update(w.club.inside?'CLUB'+w.club.round:r.encounter.stage);r.previousKeys=new Set(r.currentKeys);}
export const RatHoleScene={key:'RatHoleScene',preload(this:any){
this.load.spritesheet('world25',asset('assets/world25.webp'),{frameWidth:192,frameHeight:192});
this.load.spritesheet('living',asset('assets/living.webp'),{frameWidth:192,frameHeight:160});
this.load.spritesheet('fullmotion',asset('assets/fullmotion.webp'),{frameWidth:192,frameHeight:160});
this.load.image('club',asset("assets/club.png"));for(const sheet of sheets)this.load.spritesheet(sheet,asset('assets/motion/'+sheet+'.png'),{frameWidth:192,frameHeight:160});this.load.spritesheet('rivals14',asset('assets/motion/rivals14.png'),{frameWidth:485,frameHeight:404});this.load.spritesheet('rivals',asset('assets/enemies/rivals.png'),{frameWidth:128,frameHeight:128});for(const sheet of spriteSheetsForManifest())this.load.spritesheet(sheet.assetKey,asset(sheet.path),{frameWidth:sheet.frameWidth,frameHeight:sheet.frameHeight});},create(this:any){const world=createWorld();world.pickups=[createPickup('BOTTLE',230,340),createPickup('MIC_STAND',1320,320)];const currentKeys=new Set<string>(),touchController=new TouchController(),disposeTouch=installTouchControls(touchController),presenter=new ActorPresenter(this);const loader=new VenueLoader(this,()=>{
  const r=runtime(this);
  r.venue.setTexture('club').setScale(1).setDepth(-400);
  r.presenter.removeMissing([]);r.fx.clearVenue();
  r.panorama?.destroy();r.panorama=undefined;
  for(const b of r.bikes??[])b.destroy();
  for(const layer of r.layers)layer.destroy();
  r.bikes=[];r.layers=[];
});const rehearsal=installRehearsal(this.sound?.context),encounter=createRatHoleEncounter(),show=installShow(world,rehearsal,encounter,this.sound?.context),taps=new Set<string>();
const status=this.add.text(26,78,'',{fontFamily:'monospace',fontSize:'13px',fontStyle:'bold',color:'#8cffdf'}).setDepth(10000);
const guide=this.add.text(0,0,'',{fontFamily:'monospace',fontSize:'13px',fontStyle:'bold',color:'#fff7d4'}).setOrigin(.5,0).setDepth(10000);
const bandText=this.add.text(26,109,'',{fontFamily:'monospace',fontSize:'13px',fontStyle:'bold',color:'#fff3c0'}).setDepth(10000);
const chain=this.add.text(321,17,'',{fontFamily:'monospace',fontSize:'14px',fontStyle:'bold',color:'#ffda75'}).setDepth(10000);
const meter=this.add.text(321,45,'',{fontFamily:'monospace',fontSize:'12px',fontStyle:'bold',color:'#8bffe0'}).setDepth(10000);
const health=this.add.text(286,38,'',{fontFamily:'monospace',fontSize:'12px',fontStyle:'bold',color:'#ff96b4'}).setOrigin(1,0).setDepth(10000);
const prompt=(y:number,px:number)=>this.add.text(480,y,'',{fontFamily:'monospace',fontSize:px+'px',fontStyle:'bold',color:'#fff5dc'}).setOrigin(.5,0).setDepth(10000);
this.__pollyRuntime={lesson:prompt(142,20),tip:prompt(169,15),padUI:document.body.classList.contains("touch-capable")?document.getElementById("touch-controls"):null,loader,health,chain,meter,passageArt:new PassageArt(this),bandText,venue:this.add.image(0,0,"club").setOrigin(0,0).setDepth(-400).setVisible(false),show,taps,status,guide,rehearsal,fx:new ImpactLayer(this),world,encounter,clock:new FixedStepClock(),currentKeys,previousKeys:new Set<string>(),touchController,disposeTouch,presenter,debugMode:'AESTHETIC',layers:[],graphics:this.add.graphics().setDepth(9900),text:this.add.text(26,19,'',{fontFamily:'monospace',fontSize:'15px',fontStyle:'bold',color:'#ffdb89'}).setScrollFactor(0).setDepth(10000),hpText:this.add.text(26,54,'',{fontFamily:'monospace',fontSize:'11px',color:'#e5d7dc'}).setScrollFactor(0).setDepth(10000),moveText:this.add.text(720,88,'',{fontFamily:'monospace',fontSize:'34px',fontStyle:'bold',color:'#ffe276',stroke:'#111111',strokeThickness:5}).setScrollFactor(0).setDepth(10000)} as SceneRuntime;const keys=new AbortController();
const state=runtime(this);
state.hudLabels=(['lesson','tip','text','hpText','bandText','health','chain','meter','status','moveText','guide'] as const)
  .map(key=>state[key]=new HudLabel(state[key]));
const reset=()=>{currentKeys.clear();taps.clear();runtime(this).previousKeys.clear();touchController.resetMove();touchController.setSprint(false);touchController.consumeIntent();};
window.addEventListener('polly-reset',reset,{signal:keys.signal});
watchGraphics(this.game.canvas,keys.signal,on=>{
  state.lost=on;reset();state.clock.remainderMs=0;
  if(on&&show.running())rehearsal.loading(true);
});
window.addEventListener('keydown',(ev:KeyboardEvent)=>{
  if(state.lost)return;
  if(!show.running()||ev.ctrlKey||ev.altKey||ev.metaKey)return;
  if(ev.code.startsWith('Arrow') && !(ev.target instanceof HTMLInputElement || ev.target instanceof HTMLSelectElement))ev.preventDefault();
  if(ev.code==='Space'&&!(ev.target instanceof HTMLInputElement||ev.target instanceof HTMLSelectElement))ev.preventDefault();
  if(!ev.repeat&&(ev.code==='KeyJ'||ev.code==='KeyK'||ev.code==='KeyL'||ev.code==='Space'))taps.add(ev.code);
  if(ev.code==='KeyE'&&!world.punk&&!world.glam&&world.club.finished&&!world.club.encore){reset();encore(world);return;}
  if(ev.code==='KeyR'&&(world.club.finished||world.polly.state==='KO')){reset();if(!show.retry())window.location.reload();}
  else if(access.toggle&&ev.code.startsWith('Shift')){
    if(!ev.repeat){
      if(currentKeys.has('ShiftLeft'))currentKeys.delete('ShiftLeft');
      else currentKeys.add('ShiftLeft');
    }
  }else currentKeys.add(ev.code);
},{signal:keys.signal});
window.addEventListener('keyup',ev=>{if(!access.toggle||!ev.code.startsWith('Shift'))currentKeys.delete(ev.code);},{signal:keys.signal});
window.addEventListener('blur',reset,{signal:keys.signal});
document.addEventListener('visibilitychange',reset,{signal:keys.signal});
window.addEventListener('resize',()=>{if(isGameplayInputBlocked())reset();},{signal:keys.signal});
this.input.on('pointerdown',()=>{if(!show.running()||world.gig)return;if((world.punk||world.glam)&&world.club.finished){reset();show.exitCity();return;}if(world.club.finished&&!world.club.encore&&world.club.bass){reset();show.backstage();return;}if(world.club.finished&&!world.club.encore){reset();encore(world);return;}if(world.club.finished||world.polly.state==='KO'){reset();if(!show.retry())window.location.reload();}});this.events?.once?.('shutdown',()=>{keys.abort();show.dispose();runtime(this).rehearsal.dispose();disposeTouch();presenter.destroy();});
this.scene.setVisible(false);
},update(this:any,_time:number,delta:number){
  const r=runtime(this);
  if(inputMode.paused||r.lost||r.show.screening())return;
  const running=r.show.running();
  const id=running?venueFor(r.world):undefined;
  const ready=r.loader.ready(id,id==='hidden'?r.world.punk?.secret:undefined);
  if(running)r.rehearsal.loading(!ready);
  const visible=running&&ready&&!document.hidden&&!isGameplayInputBlocked();
  if(this.sys.settings.visible!==visible)this.scene.setVisible(visible);
  if(!visible)return;
  if(id==='street'&&!r.layers.length){
    r.layers=RAT_HOLE_LAYERS.map(layer=>this.add.image(layer.worldX,0,layer.assetKey).setOrigin(0,0).setDepth(layer.depth));
  }
  r.rehearsal.frame(r.world.jax.enabled,r.world.club.bass,r.world);r.clock.advance(delta,dt=>combatStep(this,dt));
  if(r.show.running()&&venueFor(r.world)===id){
    render(this);
    if(inputMode.pad||customKeys()){
      for(const field of [r.chain,r.meter,r.moveText,r.hpText,r.status,r.bandText]){
        if(field.visible)field.setText(gameHints(field.text));
      }
    }
    if(access.read){
      const spoken=document.getElementById('spokenPit');
      const cue=r.lesson.visible?r.lesson.text:r.guide.visible?r.guide.text:r.moveText.visible?r.moveText.text:'';
      if(spoken&&cue&&spoken.textContent!==cue)spoken.textContent=cue;
    }
    for(const label of r.hudLabels??[])label.flush();
    r.show.soundFrame(r.moveText.visible?r.moveText.text:'');
  }
}};
