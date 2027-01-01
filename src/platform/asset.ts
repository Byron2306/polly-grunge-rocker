export function asset(path:string):string{
  return (globalThis as {pollyAssets?:Record<string,string>}).pollyAssets?.[path] ?? (path==='assets/music/marrow.mp3'?path+'?r27':
    /^assets\/music\/(glam|punk|backline-[a-z-]+|chainsaw)\.(mp3|ogg)$/.test(path)?path+'?r27':path);
}

// The old foe atlases have only two rows. Keep standalone blob URLs intact.
export function foeArt(path:string){
  const url=asset(path);
  return url===path?url+'?r25b':url;
}
