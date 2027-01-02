const symbols={
  play:'M6 3L21 12 6 21Z',
  map:'M2 5L9 2 15 5 22 2V19L15 22 9 19 2 22ZM9 2V19M15 5V22',
  sound:'M2 9V15M7 5V19M12 2V22M17 7V17M22 10V14',
  garage:'M2 21V8L12 2 22 8V21H18V10H6V21ZM6 14H18M6 18H18',
  menu:'M2 5H22M2 12H22M2 19H22'
};
function icon(name:keyof typeof symbols){
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+symbols[name]+'" fill="'+(name==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.4"/></svg>';
}
export function poster(){
  const drops=Array.from({length:48},(_,i)=>
    '<i style="left:'+((i*37)%101)+'%;animation-delay:-'+(i*.73)+'s;animation-duration:'+(1.1+i%7*.21)+'s"></i>').join('');
  return `<div id="poster">
    <div class="stageLights" aria-hidden="true"><b></b><b></b>${drops}</div>
    <small id="edition">1.0 RC3 &nbsp; / &nbsp; OPENING NIGHT</small>
    <div id="menu">
      <button id="start">${icon('play')}<span>PLAY RAT HOLE</span></button>
      <button id="worldTour">${icon('map')}WORLD TOUR</button>
      <button id="liveRoom">${icon('sound')}SONORIS LIVE</button>
      <button id="openBay">${icon('garage')}GARAGE</button>
      <button id="more23" aria-expanded="false" aria-controls="tour">${icon('menu')}MORE</button>
    </div>
    <button id="titleTrack" title="Blitz + Lux • Backline">▶ BACKLINE</button>
    <button id="accessOpen">⚙ SETTINGS</button>
    <button id="pace" title="Choose combat assistance and song speed"></button>
    <button id="help">? &nbsp; HOW TO PLAY</button>
    <section id="tour" aria-label="More options" hidden>
      <header>BACKSTAGE PASS<button id="closeMore">BACK ×</button></header>
      <h3>TOUR & BAND</h3>
      <div><button id="book">TOUR BOOK</button><button id="reel">INTRO FILM</button><button id="backstage" hidden>BACKSTAGE</button>
      <button id="continue" hidden>CONTINUE</button></div>
      <h3>QUICK PLAY</h3>
      <div><button id="mode">◆ STORY / POLLY + JAX</button><button id="club">SKIP TO CLUB</button>
      <button id="city">GLAM CITY</button><button id="encore">ENCORE ▶</button></div>
      <h3>AUDIO</h3>
      <div><button id="talk">VOICES ON</button><button id="music">MUSIC ON</button>
      <button id="listen">SOUNDCHECK</button><button id="mixMode" title="Stereo uses less memory during fights">COMBAT • LIVE</button></div>
    </section>`;
}
