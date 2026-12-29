// Keep the menu and its stacking rules in the same module graph even with an old index.
export function mountShowStyle(){
  document.body.classList.add('opening');
  const style=document.createElement('style');
  style.textContent=`
    body.opening #deck,body.opening #touch-controls{display:none!important}
    #title{position:fixed;inset:0;background:#090611;z-index:45;display:grid;place-items:center}
    #poster{position:relative;width:min(100vw,177.778vh);aspect-ratio:16/9;background-size:cover;container-type:inline-size}
    #menu{position:absolute;left:5%;width:29%;bottom:6%;display:grid;gap:.65cqw}
    #menu div{display:flex;gap:.6cqw}
    #title button{border:1px solid #a4556d;background:#130e1ae8;color:#fff1cf;padding:.7cqw;font:900 1.45cqw monospace;cursor:pointer;letter-spacing:.06em;flex:1;box-shadow:0 .3cqw #390e24}
    #title #start{background:#ffca58;color:#1c1020;border:0;font-size:2.12cqw;padding:1cqw;box-shadow:.4cqw .4cqw #d71e59;transform:rotate(-1deg);margin-bottom:.45cqw}
    #title #start span{color:#ad173e}
    #title button:hover,#title button:focus-visible{outline:2px solid #ffefbc;filter:brightness(1.25)}
    #tour{position:absolute;right:3%;top:4%;display:flex;gap:.8cqw}
    #title #tour button{white-space:nowrap;padding:1cqw 1.5cqw;background:#140917ee;color:#ffcd63}
    #title #tour #continue{background:#7dffdb;color:#190e23}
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
    #guide h2,#guide b{color:#ffce60}#guide h2{margin:0}#guide button{width:100%}
    #caption{position:fixed;z-index:24;bottom:6%;left:50%;transform:translateX(-50%);background:#130b19eb;color:#fff1cf;font:bold clamp(12px,1.4vw,19px) monospace;text-align:center;padding:6px 12px;border-left:4px solid #ff3880;pointer-events:none}
    body.touch-capable #caption{bottom:12%;max-width:38%}
    @media(max-width:850px){#deck{width:46vw!important}#deck button{padding:4px!important}#deck a{display:none}}

    body.opening #game-root{visibility:hidden}
    #title #poster{background-color:#140916}
    #title #hint{font-size:1.22cqw;color:#fff2d7;text-align:center;text-shadow:1px 1px #000}
    body.touch-capable #title #hint{display:none}
    #title #menu{bottom:4%}
    #title #guide{z-index:1}
  `;
  document.head.append(style);
  return style;
}
