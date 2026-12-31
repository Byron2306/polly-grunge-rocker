import type {Musician} from './garage.js';
import type {Save} from './profile.js';
import {relation} from './learning.js';
import {roomCounts,routeState} from './road.js';

export const stops=['Rat Hole','Glam City','Unit 13','Rust','Ossuary','Frostmere','Meridian','Capital'];
export const titles=['Half the rent','The mirror','Outside the fence','Passenger seat','Four knocks','One missed call','The second hand','Dead air'];
export const codas=['The split','Dressing room six','Spare key','Custom paint','Blue leader','Sunday morning','In her own time','Six weeks later'];
export type Line=[Musician,string,number?];
type Take={location:string;lines:Line[];answers:[string,string];reply:[Line[],Line[]]};
export function close(s:Save,a:Musician,b:Musician){
  return ['Reconciled','In sync','Friends'].includes(relation(s.learning,a,b));
}
export function opening(i:number,s:Save):Take{
  const friends=close(s,'blitz','lux'),allies=close(s,'rook','sable');
  const scenes:Take[]=[
    {location:'Loading bay • 18:04',lines:[
      ['jax','Did you put a tenner in my kick drum?'],
      ['polly','That’s the float for the merch table.'],
      ['jax','Polly. We own one T-shirt. You’re wearing it.',1],
      ['polly','If we fill the Rat Hole tonight I can pay half my rent.'],
      ['jax','And the other half?']],
      answers:['Sell the shirt.','Ask about the sofa.'],
      reply:[[['polly','Large. One careful owner. Slightly damp.',1],['jax','Fine. I’ll start the bidding at my last tenner.',1]],
        [['polly','How long’s your sofa?'],['jax','Five foot. Six if we take a saw to the armrest.',1],['polly','You’d do that?'],['jax','Already did.']]]},
    {location:'Van mirror • 20:16',lines:[
      ['vix','There’s a man at the stage door measuring our hair.',2],
      ['lux','That’s Vice’s stylist. I once made him cry with a crimping iron.',1],
      ['finn','Can the five of us even fit on that stage?'],
      ['lux','In heels you get another eight inches of stage. Vertically.']],
      answers:['Let Lux do the eyeliner.','Put Finn in the heels.'],
      reply:[[['polly','Right. Make me terrifying.'],['lux','Look up. Think about the last bloke who asked if you were with the band.',2]],
        [['polly','Finn, those gold ones are your size.'],['finn','I know. I brought them.',1]]]},
    {location:'Last bus to the Bowl',lines:[
      ['jax','Kid on the back seat has my signature on her school bag.'],
      ['polly','Want me to get a pen?'],
      ['jax','I signed that bag through a fence. Ratchet wouldn’t let her in.',2],
      ['jax','She’s coming over. What do I say?']],
      answers:['Tell her what you signed.','Give her the set list.'],
      reply:[[['polly','Tell her where the money went. Then let her be angry.'],['jax','Can you sit here while I do it?'],['polly','Move your bag.']],
        [['polly','Pass her this. Let her cross off the songs she hates.'],['jax','That’s my entire solo.',2],['polly','Kid’s got taste.',1]]]},
    {location:'Petrol station • Pump 3',lines:[
      ['blitz','One helmet. One stupidly expensive passenger.'],
      ['lux',friends?'I packed your spare earplugs. Front pocket, sweetheart.':'Your bike smells like a deep fryer with a death wish.',1],
      ['blitz','Kit used to draw teeth on the back of my helmet. Said it made the lorries back off.'],
      ['lux','You kept it. Even the stupid little fangs.']],
      answers:['Ask Lux to fix the paint.','Give Blitz the marker.'],
      reply:[[['polly','Lux, can you touch up the chipped one?'],['lux','Hold this. I can do chrome with two nail varnishes.',1]],
      [['polly','Here. Give it a smile.'],['blitz','Kit drew the teeth. I did the little gap in the middle.',1]]]},
    {location:'Overnight ferry • Deck B',lines:[
      ['rook','Four knocks. Every bloody time the engine turns over.',2],
      ['sable',allies?'I heard it too. I saved you a seat.':'If you’re going to pace, take those boots off.',allies?0:2],
      ['rook','Cal knocked like that when he got home. I’d knock back so he knew I was awake.'],
      ['polly','It’s doing it again.']],
      answers:['Knock back.','Sit with him.'],
      reply:[[['polly','Like this?'],['rook','Bit quick. Here, give me your hand. One, two…',1]],
        [['polly','I’ve got the first watch.'],['rook','Good. Wake me up if I fall asleep. I want to hear it.']]]},
    {location:'Northbound • No signal',lines:[
      ['sable','My sister’s number is still under ICE. In case of emergency.'],
      ['rook','I thought that was just how you filed people.',1],
      ['sable','Ylva left forty messages. I kept one. It’s mostly wind.'],
      ['sable','Do you want to hear it?']],
      answers:['Share the headphones.','Give her some space.'],
      reply:[[['polly','Left ear’s mine.'],['sable','There. Behind the wind. She’s humming my harmony.']],
      [['polly','Keep it for yourself. We’ll be in the buffet car.'],['sable','Bring me the worst coffee they have. Two sugars.',1]]]},
    {location:'Meridian • Platform 7',lines:[
      ['iris','The station clock is seven seconds fast. Every other clock agrees with it.'],
      ['dex','So how do you know?'],
      ['iris','Mum leaves the house at nine. At nine oh two, she passes that window.'],
      ['iris','She’s early. I’ve had six years to plan what to say and she’s early.',2]],
      answers:['Wave her over.','Tap the window.'],
      reply:[[['polly','I’ll wave. You can hide behind Dex.'],['dex','I’m a bass player. I’m professionally invisible.',1]],
      [['polly','Show me the rhythm.'],['iris','Three, two, two. Oh. She finished the last two.',1]]]},
    {location:'Capital ring road • 04:39',lines:[
      ['finn','Voss just offered me a solo contract.'],
      ['vix','You too? How much?'],
      ['finn','Enough to buy the Rat Hole. Twice.'],
      ['polly','You haven’t said no yet.'],
      ['finn','I wanted to know if you’d ask me to stay.']],
      answers:['Ask him to stay.','Hand him the mic.'],
      reply:[[['polly','Please stay. I hate singing that high and I’d miss you like hell.'],['finn','Christ. I had a whole speech ready.',1]],
      [['polly','I wrote this verse for you. Read the bit in the margin.'],['finn','“Wait for Finn. However long it takes.”']]]}
  ];
  return scenes[i];
}

export function ending(i:number,s:Save):Line[]{
  const r=s.road,answer=s.tapes[i],a=answer===1,b=answer===2;
  const scenes:Line[][]=[
    [['dex','Five shares. One tenner. I owe the sound guy a pound.'],
     ['jax',a?'Sold your T-shirt. You can borrow my jacket.':b?'Van’s outside. I put fresh sheets on the sofa.':'You can stay at mine tonight.'],
     ['polly','Five names on the bill, though. Look at that.',1]],
    [['lux','Vice left the room without taking his mirror. That’s a first.',1],
     ['vix',a?'You’ve got eyeliner halfway down your neck.':b?'Finn, take the heels off. You’re denting the van.':'Somebody get a photo before we wash this off.'],
     ['finn','Already got one. It’s the cover of our first single.',1]],
    [['jax',r.benefit?'They’ve had the new kit ten minutes. Already cracked a stick.':'The room’s open. Still need to raise enough for a kit.'],
     ['polly','That kid from the bus is waiting outside.'],
     ['jax',a?'She’s still angry. Good. She’s taking the door shift with me.':b?'I’ve put her in charge of the running order. God help my solo.':'Tell her I’ve got a spare key.',1]],
    [['blitz','Kit signed the helmet. Said I’m allowed to ride with her again.'],
     ['lux',a?'Did she like my chrome fang?':b?'Did she notice you got the gap on the wrong side?':'Did you tell her who cleaned the thing?'],
     ['blitz',close(s,'blitz','lux')?'She wants you on the next record. So do I.':'She said your hair’s a traffic hazard.',1]],
    [['sable','Found the blue leader. Six inches of tape before the first note.'],
     ['rook',a?'There’s Polly’s knock. Same tempo and everything.':b?'That’s what I heard on the ferry while you sat with me.':'He’s tapping the rim with his ring.'],
     ['rook','I kept trying to remember the way he played. I’d forgotten how he laughed.']],
    [['sable',r.encore===1?'Ylva wants a copy of the original. Just the two of us laughing.':'Ylva wants the second verse again next Sunday.'],
     ['rook',a?'Will you let me hear the harmony this time?':b?'I brought the worst coffee in town.':'Want me to drive?'],
     ['sable',close(s,'rook','sable')?'Sunday at ten. You’re family. You don’t have to ask.':'Nine sharp. Leave the blast beats in the car.',1]],
    [['iris',a?'Mum asked if the tall one was my bodyguard.':b?'Mum says we rushed the second group of two.':'Mum brought the old watch.'],
     ['dex','You’ve been winding that thing all night.'],
     ['iris','I’m setting it seven seconds fast. I want us to get there together.',1]],
    [['polly','Unit 13 sold out in eleven minutes. We didn’t even print tickets.'],
     ['jax',r.benefit?'That kid from the bus is opening on the kit we bought.':'She borrowed my kit. She’s opening. I’m her roadie.',1],
     ['iris',r.masters===1?'They’re reading the session credits on the radio. That’s my name, right after Mum’s.':'The last signed delivery slip came back today. Every master’s home.'],
     ['sable',r.encore===1?'Ylva put our laugh at the start of the new tape.':'Ylva’s here. We’re sharing a mic for the second verse.'],
     ['rook',close(s,'rook','sable')?'Sable and I left a bar for Cal. We can do it without looking at each other now.':'Sable keeps glaring at me through Cal’s empty bar. I think it helps.',1],
     ['lux','Blitz, the little girl on the door wants to borrow your helmet.'],
     ['blitz',close(s,'blitz','lux')?'Only if you teach her to paint the teeth.':'Fine. Keep your glitter away from it.',1],
     ['finn',a?'I stayed. You still have to sing the high bit.':b?'Read the margin, Pol. Your turn.':'Polly? They want to hear you.'],
     ['vix','Oi. House lights up. Let her see who’s singing back.'],
     ['dex','There’s a tenner in the kick drum.'],
     ['jax','That’s the float for the merch table.'],
     ['polly','We’ve got two shirts now.',1]]
  ];
  return scenes[i];
}

export function unlocked(s:Save,i:number,after:boolean){
  const route=routeState(s);
  return i>=0&&i<stops.length&&Number.isInteger(i)&&(after?route.counts[i]===roomCounts[i]:i<=route.selected);
}
export function remember(s:Save,i:number,pick:number){
  if(!unlocked(s,i,false)||s.tapes[i]||![1,2].includes(pick))return s;
  const tapes=s.tapes.slice();tapes[i]=pick;
  return {...s,tapes};
}

export function garageTalk(id:Musician,s:Save):Line[]{
  const quiet=close(s,'rook','sable'),ride=close(s,'blitz','lux');
  const chats:Record<Musician,Line[]>={
    polly:[['jax','Why do you always stand there, right on the crack?'],
      ['polly','At our first practice the lead only reached this far.'],
      ['jax','We bought a longer one.'],
      ['polly','Yeah. From here I can see your face when I get the riff right.',1]],
    jax:[['polly','Is that my landlord’s number on your snare?'],
      ['jax','Sometimes I need to hit something really hard.',1],
      ['jax',s.road.benefit?'The kids at Unit 13 put Ratchet’s on theirs. I’m a terrible influence.':'Here. Try it. Centre of the head.']],
    dex:[['dex','I’m going to stop playing halfway through the chorus tonight.'],
      ['polly','Why?'],
      ['dex','Every review says “I couldn’t really hear the bass.”',2],
      ['dex','Let’s see if they can hear the hole.',1]],
    vix:[['vix','Hey, don’t peel that tape off the floor.'],
      ['polly','It says “Vix falls here.”'],
      ['vix','Third night in a row. It’s choreography now.',1]],
    finn:[['finn','Can you sing the first line with me?'],
      ['polly','You sang it in front of a whole football ground.'],
      ['finn','Right. And you’re the one person in here whose opinion I care about.'],
      ['polly','Pass me the other mic.']],
    rook:[['rook','There’s a mug on my floor tom. Black tea. No sugar.'],
      ['polly','Sable’s been in here.'],
      ['rook',quiet?'She remembered. I only told her once.':'That’s a very elaborate way to mute my drums.',quiet?0:2]],
    sable:[['sable','I need a favour. If anyone asks, I was practising scales.'],
      ['polly','Was that a major chord?',1],
      ['sable',quiet?'Rook asked for something he could play at a wedding.':'A momentary lapse in judgement.',2]],
    iris:[['iris','Your fridge is in five. The fan behind it is in four.'],
      ['polly','Want me to unplug one?'],
      ['iris','Touch that plug and I’ll bite you. They’re about to come back together.',2]],
    blitz:[['blitz','Who sewed sequins on my spare jacket?',2],
      ['polly','You only own one jacket.'],
      ['blitz',ride?'Yeah. I bought a second one so Lux could have a go.':'And now it can be seen from fucking space.',ride?1:2]],
    lux:[['lux','Hold this mirror. A little higher. Perfect.'],
      ['polly','You’re looking at Blitz.'],
      ['lux',ride?'He mouths every word of my solo. It doesn’t have words.':'He’s stealing my hairspray. Watch the left hand.',1]]
  };
  return chats[id];
}
