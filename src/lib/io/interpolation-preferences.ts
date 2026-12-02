// Session-only settings, scoped to the exact source layer/assets/geometry. No
// artwork bytes or staged preview are stored here; project format stays version 1.
import type {Doc,Layer} from '$lib/core/types';
import type {InterpolationOptions} from '$lib/editor/interpolation';
const STORAGE='brainimate-interpolation-session-v1',LIMIT=12;
let memory:{key:string;options:InterpolationOptions}[]=[];
export function interpolationPreferenceKey(doc:Doc,layer:Layer):string{
 const text=JSON.stringify([doc.width,doc.height,layer.keyframes.map(k=>[k.frame,k.items.map(i=>i.type==='image'?[i.asset,i.width,i.height,i.transform,i.opacity]:i.type)])]);
 let hash=2166136261;for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619);}
 return `${layer.id}:${doc.width}x${doc.height}:${layer.keyframes.length}:${hash>>>0}`;
}
export function defaultInterpolationOptions(layer:Layer):InterpolationOptions{
 return {start:0,pairs:1,count:1,side:256,range:.25,mode:'motion',timing:(layer.keyframes[1]?.frame??1)-layer.keyframes[0].frame>1?'keep':'extend',flowQuality:'strict',background:'none',poseModel:'standard',overlap:'blend',detailLock:0,sceneBatch:false};
}
function records(){
 try{const value=JSON.parse(sessionStorage.getItem(STORAGE)??'null');if(Array.isArray(value))return value.slice(0,LIMIT).filter(x=>x&&typeof x.key==='string'&&x.options&&typeof x.options==='object') as typeof memory;}catch{/* blocked/private storage uses bounded in-memory settings */}
 return memory;
}
export function readInterpolationPreferences(doc:Doc,layer:Layer):InterpolationOptions{
 const base=defaultInterpolationOptions(layer),saved=records().find(r=>r.key===interpolationPreferenceKey(doc,layer))?.options;
 if(!saved)return base;
 const o={...base};
 const integer=(v:number,max:number)=>Number.isInteger(v)&&v>=0?Math.min(v,max):0;
 o.start=integer(saved.start,Math.max(0,layer.keyframes.length-2));
 o.pairs=Math.max(1,integer(saved.pairs,Math.min(8,layer.keyframes.length-o.start-1)));
 o.sceneBatch=saved.sceneBatch===true&&o.pairs>=2&&o.pairs<=4;
 o.count=Math.max(1,integer(saved.count,Math.min(8,Math.floor((o.sceneBatch?32:24)/o.pairs))));
 o.side=!o.sceneBatch&&saved.side===512?512:256;
 if(['motion','flow','dissolve'].includes(saved.mode))o.mode=saved.mode;
 if(['keep','extend'].includes(saved.timing))o.timing=saved.timing;
 if([.12,.25,.4].includes(saved.range))o.range=saved.range;
 if(['strict','balanced'].includes(saved.flowQuality??''))o.flowQuality=saved.flowQuality;
 if(saved.background==='border')o.background='border';
 if(saved.poseModel==='wide')o.poseModel='wide';if(saved.overlap==='sharp')o.overlap='sharp';
 if(saved.detailLock===.25||saved.detailLock===.4)o.detailLock=saved.detailLock;
 return o;
}
export function writeInterpolationPreferences(key:string,options:InterpolationOptions){
 memory=[{key,options:{...options}},...records().filter(r=>r.key!==key)].slice(0,LIMIT);
 try{sessionStorage.setItem(STORAGE,JSON.stringify(memory));}catch{/* settings must never block local generation */}
}
