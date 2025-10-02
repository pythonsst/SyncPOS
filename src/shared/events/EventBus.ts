type Handler = (...args:any[])=>void;
const map = new Map<string, Set<Handler>>();
export const on = (e:string,h:Handler)=>{(map.get(e)??map.set(e,new Set()).get(e)!).add(h); return ()=>map.get(e)?.delete(h);};
export const emit = (e:string,...a:any[])=>{map.get(e)?.forEach(fn=>fn(...a));};
