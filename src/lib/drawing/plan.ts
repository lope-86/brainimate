// A data-only adapter over existing native drawing tools. No prompt/model inference.
import type {Asset,Doc,Mat,Vec} from '$lib/core/types';
import type {DirectorTrack} from '$lib/director/camera';
import {sanitizeDirectorTrack} from '$lib/director/camera';
import {SVGPathData} from 'svg-pathdata';
import {readSvg} from '$lib/io/svgin';
import {makeDoc,makeLayer} from '$lib/editor/editor';
import {makeImageItem,makePathItem} from '$lib/core/items';
import {newId} from '$lib/core/ids';
import {strokeOutline,outlineToPath,type InkPoint} from '$lib/core/freehand';
import {defaultStyle,solid} from '$lib/core/style';
import {imageHeader} from '$lib/io/image-sequence';
import {dataUrlBytes} from '$lib/io/project';
import {makeEpisode,sanitizeEpisode,type AudioClip} from '$lib/episode/model';
import {drawingId,boundedText,finite,validateDrawingRecord,type CelStage,type DrawingProduction,type DrawingReference,type DrawingCredits} from './record';
export interface PathDrawing {kind:'path';id:string;name:string;d:string;fill:string|null;stroke:string|null;width:number;opacity?:number}
export interface StrokeDrawing {kind:'stroke';id:string;name:string;points:InkPoint[];size:number;color:string}
export interface ImageDrawing {kind:'image';id:string;name:string;asset:string;width:number;height:number;transform?:Mat}
export type Drawing=PathDrawing|StrokeDrawing|ImageDrawing;
export interface CelDrawing {id:string;at:number;hold:number;stage:CelStage;reference?:string;label:string;approved?:boolean;art:Drawing[]}
export interface DrawingLayer {id:string;name:string;role:'character'|'background'|'foreground'|'effects'|'prop'|'rough'|'colour';cels:CelDrawing[]}
export interface DrawingPlan {protocol:'brainimate.drawing.v1';title:string;story:string;canvas:{width:number;height:number;fps:12|24|30;frames:number;bg:string};credits:DrawingCredits;references:DrawingReference[];layers:DrawingLayer[];assets:Asset[];audio:Omit<AudioClip,'sceneId'>[];director?:DirectorTrack}
export const DRAWING_LIMITS={json:12*1024*1024,layers:64,cels:2000,drawings:32000,anchors:500000,points:4096,assetBytes:32*1024*1024,pixels:32_000_000,frames:100000};
export const DRAWING_CAPABILITIES={protocol:'brainimate.drawing.v1',transport:'explicit local JSON import/export',requiredRig:false,externalCalls:false,models:[] as string[],storyToArtwork:false,artwork:['editable paths','pressure strokes','original PNG/JPEG cels'],timing:['independent cels','key/breakdown/inbetween/cleanup labels','intentional holds'],review:'validate → stage isolated native project → review → guarded one-Undo Apply',limits:DRAWING_LIMITS};
const colour=(v:unknown):v is string=>typeof v==='string'&&/^#[\da-f]{6}$/i.test(v);
export function validateDrawingPlan(value:unknown):DrawingPlan {
 const p=value as DrawingPlan;if(!p||p.protocol!=='brainimate.drawing.v1'||JSON.stringify(p).length>DRAWING_LIMITS.json||!boundedText(p.title,120)||!p.title.trim()||!p.canvas||!Number.isInteger(p.canvas.width)||!Number.isInteger(p.canvas.height)||!finite(p.canvas.width,64,4096)||!finite(p.canvas.height,64,4096)||p.canvas.width*p.canvas.height>8_294_400||![12,24,30].includes(p.canvas.fps)||!Number.isInteger(p.canvas.frames)||!finite(p.canvas.frames,1,DRAWING_LIMITS.frames)||!colour(p.canvas.bg)||!Array.isArray(p.layers)||!p.layers.length||p.layers.length>DRAWING_LIMITS.layers||!Array.isArray(p.assets)||p.assets.length>512||!Array.isArray(p.audio)||p.audio.length>64)throw Error('Invalid or oversized drawing plan. Existing project is unchanged.');
 const assets:Doc['assets']={},headers=new Map<string,{width:number;height:number}>();let bytes=0,pixels=0;
 for(const a of p.assets){if(!a||!drawingId(a.id)||assets[a.id]||!boundedText(a.name,240)||!['image','audio'].includes(a.type)||typeof a.data!=='string'||!a.data.startsWith('data:')||a.data.length>DRAWING_LIMITS.assetBytes*1.4)throw Error('Invalid drawing asset.');const raw=dataUrlBytes(a.data);bytes+=raw.bytes.length;if(bytes>DRAWING_LIMITS.assetBytes)throw Error('Drawing assets exceed32 MiB. Preserve originals and use a smaller working copy.');if(a.type==='image'){const h=imageHeader(raw.bytes);if(h.mime!==raw.mime||h.width<1||h.height<1||h.width*h.height>24_000_000)throw Error('Invalid or oversized PNG/JPEG drawing asset.');pixels+=h.width*h.height;headers.set(a.id,h);}else if(!/^audio\/(wav|x-wav|mpeg|mp3|mp4|ogg|flac|webm|aac)$/.test(raw.mime))throw Error('Unsupported dialogue/audio asset format.');assets[a.id]=a;}
 if(pixels>DRAWING_LIMITS.pixels)throw Error('Drawing references/cels exceed the32-megapixel decoded budget. Use bounded working assets.');
 if(p.director){const d=p.director;if(!Array.isArray(d.shots)||d.shots.length>128||!Array.isArray(d.impacts)||d.impacts.length>512||!d.parallax||typeof d.parallax!=='object')throw Error('Invalid drawing camera instructions.');let end=-1,keys=0;const ids=new Set<string>();for(const shot of d.shots){if(!drawingId(shot.id)||ids.has(shot.id)||!boundedText(shot.name,120)||!Number.isInteger(shot.from)||!Number.isInteger(shot.to)||shot.from<=end||shot.to<shot.from||shot.to>=p.canvas.frames||shot.followRigId!==null||!['cut','dissolve','dip','move'].includes(shot.transition)||!Number.isInteger(shot.transitionFrames)||shot.transitionFrames<0||shot.transitionFrames>shot.to-shot.from+1||!Array.isArray(shot.keys)||!shot.keys.length)throw Error('Unsupported or overlapping drawing camera shot. Use explicit native keys without rig tracking.');ids.add(shot.id);end=shot.to;let prior=-1;for(const k of shot.keys){if(++keys>2048||!Number.isInteger(k.frame)||k.frame<shot.from||k.frame>shot.to||k.frame<=prior||!finite(k.x,-p.canvas.width,p.canvas.width*2)||!finite(k.y,-p.canvas.height,p.canvas.height*2)||!finite(k.zoom,.5,5)||!finite(k.roll,-35,35)||!['linear','smooth','hold'].includes(k.ease))throw Error('Invalid drawing camera key.');prior=k.frame;}}for(const id of Object.keys(d.parallax))if(!p.layers.some(l=>l.id===id)||!finite(d.parallax[id],0,2))throw Error('Drawing camera refers to an unavailable layer/depth.');for(const i of d.impacts)if(!Number.isInteger(i.frame)||!Number.isInteger(i.frames)||i.frame<0||i.frame>=p.canvas.frames||i.frames<1||i.frames>120||!finite(i.strength,0,100)||!finite(i.flash,0,1))throw Error('Invalid drawing impact cue.');}
 const empty=makeDoc(p.canvas.width,p.canvas.height,p.canvas.fps);empty.assets=assets;validateDrawingRecord({version:1,story:p.story,credits:p.credits,references:p.references},empty);
 let cels=0,drawings=0,anchors=0;const refs=new Set(p.references.map(r=>r.id)),layers=new Set<string>();
 for(const l of p.layers){if(!drawingId(l.id)||layers.has(l.id)||!boundedText(l.name,120)||!['character','background','foreground','effects','prop','rough','colour'].includes(l.role)||!Array.isArray(l.cels)||!l.cels.length)throw Error('Invalid drawing layer.');layers.add(l.id);const ids=new Set<string>();let end=0;
  for(const c of l.cels){if(++cels>DRAWING_LIMITS.cels||!drawingId(c.id)||ids.has(c.id)||!Number.isInteger(c.at)||!Number.isInteger(c.hold)||c.at<0||c.hold<1||c.at+c.hold>p.canvas.frames||!['key','breakdown','inbetween','cleanup','hold'].includes(c.stage)||!boundedText(c.label,1000)||c.approved!==undefined&&typeof c.approved!=='boolean'||!Array.isArray(c.art)||c.art.length>1000)throw Error('Invalid drawing cel or exposure.');if(c.at<end)throw Error('Drawing exposures overlap or are out of order.');if(c.reference!==undefined&&!refs.has(c.reference))throw Error('Drawing cel refers to a missing character/environment reference.');ids.add(c.id);end=c.at+c.hold;const artIds=new Set<string>();
   for(const a of c.art){if(++drawings>DRAWING_LIMITS.drawings||!a||!drawingId(a.id)||artIds.has(a.id)||!boundedText(a.name,120))throw Error('Invalid drawing or duplicate artwork ID.');artIds.add(a.id);
    if(a.kind==='path'){if(!boundedText(a.d,64000)||!a.d.trim()||!/^[MmLlHhVvCcSsQqTtAaZz\deE+.,\s-]+$/.test(a.d)||a.fill!==null&&!colour(a.fill)||a.stroke!==null&&!colour(a.stroke)||!finite(a.width,0,100)||a.opacity!==undefined&&!finite(a.opacity,0,1))throw Error('Invalid drawing path/paint.');try{const commands=new SVGPathData(a.d).commands;for(const command of commands)for(const v of Object.values(command))if(typeof v==='number'&&(!Number.isFinite(v)||Math.abs(v)>100000))throw Error();anchors+=commands.length;}catch{throw Error('Invalid or unbounded SVG drawing path.');}}
    else if(a.kind==='stroke'){if(!Array.isArray(a.points)||!a.points.length||a.points.length>DRAWING_LIMITS.points||!finite(a.size,.1,256)||!colour(a.color)||a.points.some(p=>!finite(p.x,-100000,100000)||!finite(p.y,-100000,100000)||!finite(p.pressure,0,1)))throw Error('Invalid pressure drawing stroke.');anchors+=a.points.length;}
    else if(a.kind==='image'){const h=headers.get(a.asset);if(!h||!finite(a.width,1,8192)||!finite(a.height,1,8192)||Math.abs(a.width/a.height-h.width/h.height)>.001||a.transform&&(!Array.isArray(a.transform)||a.transform.length!==6||a.transform.some(v=>!finite(v,-100000,100000))))throw Error('Invalid image drawing or changed source proportions.');}
    else throw Error('Unsupported drawing operation. Use native path, stroke or PNG/JPEG image data.');if(anchors>DRAWING_LIMITS.anchors)throw Error('Drawing control-point budget exceeded. Split the production into scenes.');
   }
  }
 }
 if(p.audio.some(c=>!drawingId(c.id)||assets[c.asset]?.type!=='audio'||!boundedText(c.name,240)||!['dialogue','sfx','music'].includes(c.kind)||!finite(c.start,0,p.canvas.frames/p.canvas.fps)||!finite(c.offset,0,300)||!finite(c.duration,.001,300)||!finite(c.gain,0,2)||typeof c.muted!=='boolean')||new Set(p.audio.map(c=>c.id)).size!==p.audio.length)throw Error('Invalid or missing drawing soundtrack.');
 return p;
}
export function parseDrawingPlan(json:string):DrawingPlan {if(json.length>DRAWING_LIMITS.json)throw Error('Drawing plan exceeds12 MiB.');return validateDrawingPlan(JSON.parse(json));}
export async function compileDrawingPlan(value:DrawingPlan,signal:AbortSignal,onprogress:(done:number,total:number)=>void=()=>{}):Promise<Doc>{
 const check=()=>{if(signal.aborted)throw new DOMException('Drawing compilation cancelled','AbortError');};check();const p=validateDrawingPlan(value),doc=makeDoc(p.canvas.width,p.canvas.height,p.canvas.fps);doc.name=p.title;doc.bg=p.canvas.bg;doc.assets=Object.fromEntries(p.assets.map(a=>[a.id,{...a}]));doc.layers=[];doc.drawingProduction=structuredClone({version:1,story:p.story,credits:p.credits,references:p.references} satisfies DrawingProduction);const total=p.layers.reduce((n,l)=>n+l.cels.length,0);let done=0;const nativeLayers=new Map<string,string>();
 for(const l of p.layers){check();const layer=makeLayer(l.name,'#80cfc4');nativeLayers.set(l.id,layer.id);layer.drawingRole=l.role;layer.length=p.canvas.frames;layer.keyframes=[];
  for(const c of l.cels){check();const items:Doc['layers'][number]['keyframes'][number]['items']=[];
   for(const a of c.art){let item;
    if(a.kind==='path'){const imported=readSvg({tag:'svg',attrs:{width:String(p.canvas.width),height:String(p.canvas.height)},text:'',children:[{tag:'path',attrs:{d:a.d,fill:a.fill??'none',stroke:a.stroke??'none','stroke-width':String(a.width),opacity:String(a.opacity??1),'stroke-linecap':'round','stroke-linejoin':'round'},text:'',children:[]}]},a.name);item=imported.item;if(!item||imported.skipped||imported.linked)throw Error('Drawing path could not be imported without loss.');item.name=a.name;}
    else if(a.kind==='stroke'){const options={size:a.size,thinning:.6,smoothing:.5,streamline:.2,simulatePressure:false,last:true},outline=strokeOutline(a.points,options);item=makePathItem(a.name,outlineToPath(outline,a.points,a.size,.35),defaultStyle(solid(a.color),null,0));}
    else item=makeImageItem(a.asset,a.name,a.width,a.height,a.transform?[...a.transform]:undefined);
    // SVG source paths remain in the drawing plan. Millipixel native coordinates
    // avoid serializing floating-point expansion from arc conversion on every cel.
    const compact=(i:typeof item)=>{if(i.type==='path')for(const contour of [i.path,...i.subpaths])for(const a of contour.anchors)for(const key of ['x','y','ix','iy','ox','oy'] as const)a[key]=Math.round(a[key]*1000)/1000;if(i.type==='group')for(const child of i.children)compact(child);};compact(item);
    item.id=newId();items.push(item);
   }
   layer.keyframes.push({frame:c.at,items,pose:{},tween:null,label:c.label,drawing:{version:1,id:c.id,stage:c.stage,...(c.reference?{reference:c.reference}:{}),note:c.label,...(c.approved!==undefined?{approved:c.approved}:{})}});
   const next=l.cels[l.cels.indexOf(c)+1];if(c.at+c.hold<p.canvas.frames&&(!next||next.at>c.at+c.hold))layer.keyframes.push({frame:c.at+c.hold,items:[],pose:{},tween:null,label:'Intentional blank exposure'});
   if(++done%4===0){onprogress(done,total);await new Promise<void>(resolve=>setTimeout(resolve,0));}
  }
  if(layer.keyframes[0].frame>0)layer.keyframes.unshift({frame:0,items:[],pose:{},tween:null,label:'Before drawing exposure'});doc.layers.push(layer);
 }
 if(p.director){const director=structuredClone(p.director);director.parallax=Object.fromEntries(Object.entries(director.parallax).map(([id,depth])=>[nativeLayers.get(id)!,depth]));doc.director=sanitizeDirectorTrack(director,doc);if(!doc.director)throw Error('Camera instructions were invalid; no partial project returned.');}
 if(p.audio.length){doc.episode=makeEpisode(doc);doc.episode.scenes[0].frames=p.canvas.frames;doc.episode.audio=p.audio.map(c=>({...c,id:newId(),sceneId:doc.episode!.active}));doc.episode=sanitizeEpisode(doc.episode,doc);}
 check();onprogress(total,total);return doc;
}
