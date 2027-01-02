// Keep the menu and its stacking rules in the same module graph even with an old index.
export function mountShowStyle(){
  document.body.classList.add('opening');
  const style=document.createElement('style');
  style.textContent=`
    body.opening #deck,body.opening #touch-controls{display:none!important}
    #title{position:fixed;inset:0;background:#090611;z-index:45;display:grid;place-items:center}
    #poster{position:relative;width:min(100vw,177.778vh);aspect-ratio:16/9;background-size:cover;container-type:inline-size}
    #title button{border:1px solid #a4556d;background:#130e1ae8;color:#fff1cf;padding:.7cqw;font:900 1.45cqw monospace;cursor:pointer;letter-spacing:.06em;flex:1;box-shadow:0 .3cqw #390e24}
    #title button:hover,#title button:focus-visible{outline:2px solid #ffefbc;filter:brightness(1.25)}
    #case{position:absolute;inset:5% 11%;z-index:4;background:#160e1cfa;border:2px solid #ff4475;box-shadow:0 0 0 100vw #08050ace;padding:2cqw 3cqw;color:#fceacf;font:bold 1.45cqw monospace}
    #case h2{color:#ffca58;margin:.4cqw 0;font-size:2.7cqw}
    #case h3{color:#7dffdb;margin:.6cqw 0 1.2cqw}
    #faces,.actions{display:flex;gap:.8cqw}
    #faces>div{text-align:center;flex:1;background:#302036;padding:1cqw 0}
    #faces>div>div{margin:auto;width:11cqw;height:11cqw;background-repeat:no-repeat}
    #faces small{display:block;color:#ffb466}
    #notice{color:#f9bcce;min-height:3.6cqw}
    #title #confirm{color:#111;background:#7dffdb}
    #deck #lineup{position:absolute;top:100%;left:0;background:#ffcc64;color:#180918;font-size:11px}
    #deck #backup{position:absolute;top:100%;right:0;font-size:11px;color:#81ffdc;background:#140917ec}
    #guide{position:absolute;inset:4% 13%;background:#130c1bf7;box-shadow:0 0 0 100vw #0b03159e;border:2px solid #fa4384;color:#fff3dd;font:1.73cqw/1.3 monospace;padding:2.5cqw}
    #title #tryBlood{background:#ffcb52;color:#190e1d;min-height:34px}
    #drill{position:fixed;inset:0;z-index:44;pointer-events:none}
    #drill [hidden],#drill:has(#scoreBlood:not([hidden])) #stopBlood{display:none}
    #drill button{pointer-events:auto;background:#200f22;color:#ffedc4;border:1px solid #ff5786;font:bold clamp(10px,1.3vw,16px) monospace;min-height:36px;padding:6px 12px;cursor:pointer}
    #drill #stopBlood{position:absolute;top:max(4px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));background:#160918f5}
    #scoreBlood{pointer-events:auto;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:min(92vw,510px);padding:clamp(12px,4vh,36px);background:#180e21f7;box-shadow:0 0 0 110vmax #090613cc;border-top:5px solid #ff416e;text-align:center;font:bold clamp(12px,1.6vw,17px)/1.4 monospace}
    #scoreBlood strong{display:block;color:#ffcd53;font:italic 1000 clamp(24px,5vw,42px) sans-serif;margin:.25em 0;text-shadow:2px 2px #bf184b}
    #scoreBlood output{color:#8affe3}
    #scoreBlood #againBlood{background:#ffcd53;color:#180e21;margin-right:10px}
    body:has(#drill:not([hidden])) #deck{visibility:hidden}
    body:has(#scoreBlood:not([hidden])) #touch-controls{display:none!important}
    #guide h2,#guide b{color:#ffce60}#guide h2{margin:0}#guide button{width:100%}
    #caption{position:fixed;z-index:24;bottom:6%;left:50%;transform:translateX(-50%);background:#130b19eb;color:#fff1cf;font:bold clamp(12px,1.4vw,19px) monospace;text-align:center;padding:6px 12px;border-left:4px solid #ff3880;pointer-events:none}
    body.touch-capable #caption{bottom:4%;left:54%;width:36%;padding:4px;font-size:clamp(10px,1.53vw,15px)}
    #title #audition{z-index:6}
    @media(max-width:850px){#deck button{padding:4px!important}#deck a{display:none}}

    body.opening #game-root{visibility:hidden}
    #title #poster{background-color:#140916}
    #title #hint{font-size:1.22cqw;color:#fff2d7;text-align:center;text-shadow:1px 1px #000}
    body.touch-capable #title #hint{display:none}
    #poster{overflow:hidden;isolation:isolate}
    #poster::before{content:"";position:absolute;inset:0;background:linear-gradient(30deg,#0d0618cc,transparent 53%);pointer-events:none}
    .stageLights{position:absolute;inset:0;pointer-events:none;overflow:hidden;mix-blend-mode:screen}
    .stageLights b{position:absolute;left:61%;top:-10%;width:32%;height:125%;transform-origin:50% 0;background:linear-gradient(#ff40737a,#ff835306);clip-path:polygon(41% 0,59% 0,100% 100%,0 100%);animation:beam 9s ease-in-out infinite alternate}
    .stageLights b+b{left:40%;background:linear-gradient(#7336e667,#ff73f409);animation:beam 7s -4s ease-in-out infinite alternate-reverse}
    .stageLights i{position:absolute;top:0;width:1px;height:5%;background:linear-gradient(transparent,#ffd3ed88);animation:rain linear infinite}
    @keyframes rain{from{transform:translate(4cqw,-4cqw) rotate(11deg)}to{transform:translate(-9cqw,61cqw) rotate(11deg)}}
    @keyframes beam{from{transform:rotate(-26deg);opacity:.48}to{transform:rotate(33deg);opacity:.96}}
    #title #menu{position:absolute;left:5.3%;bottom:6.8%;display:grid;width:31%;grid-template-columns:1.12fr 1fr;gap:.78cqw;transform:rotate(-1.8deg)}
    #title #menu button{position:relative;isolation:isolate;display:flex;align-items:center;gap:1.16cqw;padding:0 1.8cqw;height:5.1cqw;background:#1a1022ee;border:.16cqw solid #ad637d;box-shadow:.26cqw .27cqw #090511;font:italic 1000 2.12cqw Arial,sans-serif;letter-spacing:-.05em;transition:transform .16s,color .16s}
    #title #menu button:nth-child(-n+3){grid-column:1/-1}
    #title #menu button svg{width:2.2cqw;height:2.2cqw;flex-shrink:0}
    #title #menu #start{height:6.25cqw;color:#1c0b18;background:#ffcf59;border:none;font-size:2.58cqw;box-shadow:.5cqw .45cqw #e61b56}
    #title #menu #start span{color:inherit}
    #title #start::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(-65deg,transparent 0 .47cqw,#1a071c 0 .77cqw);left:89%;opacity:.84}
    #title #menu #worldTour{color:white;background:#cc174b;border-color:#ff4274}
    #title #menu #liveRoom{color:#79ffdc;background:#09191ef2;border-color:#53cdbb}
    #title #menu button:nth-last-child(-n+2){font-size:1.64cqw;gap:.8cqw;padding:0 1.35cqw;height:4.45cqw}
    #title #menu button:hover,#title #menu button:focus-visible{transform:translateX(.6cqw);outline:.18cqw solid #fff6cb;filter:brightness(1.12)}
    #title #titleTrack{position:absolute;bottom:3.5%;left:41%;min-height:34px;border:1px solid #ffbf5c;background:#10091bea;color:#ffd579;font:bold max(11px,1.55cqw) monospace;letter-spacing:.08em;padding:.8cqw 1.2cqw}
    #title #titleTrack[aria-pressed=true]{border-color:#78ffe2;color:#78ffe2}
    #title #pace{position:absolute;right:2.5%;bottom:12%;color:#75ffda;border-color:#75ffda;background:#10091bf5;padding:1cqw 1.55cqw;font-size:1.55cqw}
    #title #help{position:absolute;right:2.5%;bottom:4%;font-size:1.35cqw;background:#10091bf5;padding:.9cqw 1.55cqw;border-color:#ffbb64;color:#ffda78}
    #title #tour{position:absolute;inset:6% 20%;z-index:3;background:#100b1afc;border-top:.6cqw solid #fb3969;box-shadow:0 0 0 100vw #070414bc;padding:2.3cqw 3cqw;display:block}
    #title [hidden]{display:none!important}
    #title #tour header{display:flex;align-items:center;justify-content:space-between;color:#fff2ce;font:italic 1000 3cqw Arial,sans-serif;letter-spacing:-.06em}
    #title #tour header button{flex:none}
    #tour h3{font:bold 1.35cqw monospace;color:#ffca53;letter-spacing:.16em;margin:1.6cqw 0 .7cqw}
    #tour div{display:grid;grid-template-columns:1fr 1fr;gap:.62cqw}
    #title #tour button{font-size:1.38cqw;padding:1cqw .5cqw;color:#ffeed7;background:#29182e}
    #title #tour #continue{color:#78ffda;background:#152d30}
    #title #tour #mode{color:#ffb5ce}
    #title #guide{z-index:5;overflow:auto}
    #title #case{overflow:auto}
    @media(prefers-reduced-motion:reduce){.stageLights{display:none}#title #menu button{transition:none}}

  `;
  document.head.append(style);
  return style;
}
