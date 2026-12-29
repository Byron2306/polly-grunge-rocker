export function asset(path:string):string{
  return (globalThis as {pollyAssets?:Record<string,string>}).pollyAssets?.[path] ?? path;
}
