// Original character/deformation adapters; all geometry stays native and editable.
import type {Bone,Doc,ImageItem,Item,Layer,PathItem,Vec} from '$lib/core/types';
import {identity,multiply,applyPoint} from '$lib/core/mat';
import {makePathItem} from '$lib/core/items';
import {makeAnchor} from '$lib/core/path';
import {defaultStyle,solid} from '$lib/core/style';
import {newId} from '$lib/core/ids';
import {characterDemo} from '$lib/rig/character-demo';
import {cloneCharacterLayers,inferredDefinition,roleBone,characterLayers} from '$lib/rig/character';
import {addBone,originOf,tipOf,worldMatrices} from '$lib/rig/bones';
import {anchorList,autoWeights} from '$lib/rig/skin';
import {gridPoints} from './mesh';
export function proLayer(name:string,type:Layer['type']='normal'):Layer{return{id:newId(),name,type,visible:true,locked:false,outline:false,color:'#80cfc4',parent:null,keyframes:[{frame:0,items:[],pose:{},tween:null,label:''}],length:1,bones:[]};}
function softPath(name:string,points:Vec[],bones:Bone[],color:string,width=1.4):PathItem{
 const p=makePathItem(name,{closed:true,anchors:points.map(v=>makeAnchor(v.x,v.y))},defaultStyle(solid(color),solid('#20243c'),width));
 p.skin={rigid:null,weights:autoWeights(p,identity(),bones)};return p;
}
// Continuous sleeves/trousers span both bones instead of rotating separate pieces.
function sleeve(name:string,upper:Bone,lower:Bone,r:number,color:string):PathItem{
 const a=applyPoint(upper.bind,{x:0,y:0}),b=applyPoint(lower.bind,{x:0,y:0}),c=applyPoint(lower.bind,{x:lower.length,y:0});
 const centers=Array.from({length:9},(_,i)=>{const t=i/8;return t<=.5?{x:a.x+(b.x-a.x)*t*2,y:a.y+(b.y-a.y)*t*2}:{x:b.x+(c.x-b.x)*(t-.5)*2,y:b.y+(c.y-b.y)*(t-.5)*2};});
 const side=(sign:number)=>centers.map((p,i)=>{const prev=centers[Math.max(0,i-1)],next=centers[Math.min(8,i+1)],dx=next.x-prev.x,dy=next.y-prev.y,l=Math.hypot(dx,dy),w=r*(1-.22*i/8);return{x:p.x-dy/l*w*sign,y:p.y+dx/l*w*sign};});
 const p=softPath(name,[...side(1),...side(-1).reverse()],[upper,lower],color);
 // Explicit arc-length weights keep one limb independent of nearby limbs.
 p.skin!.weights=anchorList(p).map((_,i)=>{const t=(i<9?i:17-i)/8,w=Math.max(0,Math.min(1,(t-.3)/.4));return w===0?[{bone:upper.id,w:1}]:w===1?[{bone:lower.id,w:1}]:[{bone:upper.id,w:1-w},{bone:lower.id,w}];});return p;
}
export function proCharacter(width:number,height:number):{layers:Layer[];rigId:string}{
 const d=characterDemo(width,height),rig=d.layers.find(l=>l.id===d.rigId)!,art=d.layers.find(l=>l.type==='normal')!,scale=Math.min(width/640,height/360),items=art.keyframes[0].items;
 for(const part of ['arm','leg'] as const)for(const s of ['L','R'] as const){
  const role=part==='arm'?'Arm':'Leg',upper=roleBone(rig,`upper${role}${s}`),lower=roleBone(rig,`lower${role}${s}`),indexes=items.map((it,i)=>it.name===`${part} ${s} · upper`||it.name===`${part} ${s} · lower`?i:-1).filter(i=>i>=0);
  const p=sleeve(`Pro flexible ${part} ${s}`,upper,lower,(part==='leg'?7:5.5)*scale,part==='leg'?(s==='L'?'#414963':'#596685'):(s==='L'?'#335370':'#537f98'));
  items.splice(indexes[0],1,p);items.splice(indexes[1],1);
 }
 const torso=items.find(i=>i.name==='Jacket and torso');if(torso?.type==='group'){
  torso.skin=null;const bs=[roleBone(rig,'body'),roleBone(rig,'chest')];for(const child of torso.children)if(child.type==='path')child.skin={rigid:null,weights:autoWeights(child,child.transform,bs)};
 }
 const world=worldMatrices(rig.bones,{}),hip=originOf(world.get(roleBone(rig,'hip').id)!),head=originOf(world.get(roleBone(rig,'head').id)!);
 const hair=addBone(rig.bones,roleBone(rig,'head').id,{x:head.x-16*scale,y:head.y-40*scale},{x:head.x-28*scale,y:head.y+15*scale},{},{name:'Pro hair follow-through',color:'#80cfc4',reach:.7});
 const coat=addBone(rig.bones,roleBone(rig,'body').id,{x:hip.x-9*scale,y:hip.y-8*scale},{x:hip.x-13*scale,y:hip.y+30*scale},{},{name:'Pro coat follow-through',color:'#80cfc4',reach:.6});
 rig.character!.limits[hair.id]={min:-.4,max:.4};rig.character!.limits[coat.id]={min:-.3,max:.3};
 const tail=softPath('Pro hair ribbon',[{x:head.x-10*scale,y:head.y-45*scale},{x:head.x-25*scale,y:head.y-40*scale},{x:head.x-32*scale,y:head.y+23*scale},{x:head.x-21*scale,y:head.y+12*scale}],[roleBone(rig,'head'),hair],'#303e58');
 const flap=softPath('Pro flexible coat tail',[{x:hip.x-13*scale,y:hip.y-14*scale},{x:hip.x+4*scale,y:hip.y-12*scale},{x:hip.x+4*scale,y:hip.y+29*scale},{x:hip.x-19*scale,y:hip.y+32*scale}],[roleBone(rig,'body'),coat],'#304e6c');
 items.unshift(flap,tail);rig.name='Aki · Pro flexible rig';art.name='Aki · Pro weighted artwork';d.layers[0].name='Aki · Pro character';return d;
}
export function mirrorCharacter(layers:Layer[],center:number){
 const reflect:[number,number,number,number,number,number]=[-1,0,0,1,center*2,0],local:[number,number,number,number,number,number]=[1,0,0,-1,0,0];
 for(const l of layers){for(const b of l.bones){if(!b.parent){b.x=center*2-b.x;b.rotation=Math.PI-b.rotation;}else{b.y=-b.y;b.rotation=-b.rotation;}b.bind=multiply(multiply(reflect,b.bind),local);}
  if(l.character)for(const limit of Object.values(l.character.limits)){const min=limit.min;limit.min=-limit.max;limit.max=-min;}
  for(const k of l.keyframes){for(const p of Object.values(k.pose)){p.rotation=-p.rotation;p.x=-p.x;}for(const it of k.items)it.transform=multiply(reflect,it.transform);}}
}
// Opt-in auto weights for an already prepared native vector character. Heads,
// hands, images and eyes remain rigid; geometry in the source is never changed.
export function softenCharacter(doc:Doc,rigId:string):{layers:Layer[];rigId:string}{
 const copy=cloneCharacterLayers(characterLayers(doc,rigId),rigId),rig=copy.layers.find(l=>l.id===copy.rigId)!;
 const visit=(item:Item,parent=identity(),inherited:string|null=null)=>{
  const own=item.skin?.rigid??inherited,world=multiply(parent,item.transform),bone=rig.bones.find(b=>b.id===own);
  const role=Object.entries(rig.character!.roles).find(([,id])=>id===bone?.id)?.[0];
  const eligible=bone&&role&&(/^(upper|lower)(Arm|Leg)[LR]$/.test(role)||role==='body'||role==='chest');
  if(item.type==='group'){if(eligible)item.skin=null;for(const child of item.children)visit(child,world,own);}
  else if(item.type==='path'&&eligible){const family=role!.includes('Arm')?role!.slice(-4):role!.includes('Leg')?role!.slice(-4):'torso';const neighbors=rig.bones.filter(b=>{const r=Object.entries(rig.character!.roles).find(([,id])=>id===b.id)?.[0],same=family==='torso'?r==='body'||r==='chest':r?.endsWith(family);return same&&(b.id===bone.id||b.parent===bone.id||bone.parent===b.id);});item.skin={rigid:null,weights:autoWeights(item,world,neighbors)};}
 };for(const l of copy.layers)for(const k of l.keyframes)for(const item of k.items)visit(item);return copy;
}
export const LANDMARK_NAMES=['headTop','neck','chest','hip','shoulderL','elbowL','wristL','shoulderR','elbowR','wristR','hipL','kneeL','ankleL','hipR','kneeR','ankleR'] as const;
export type Landmarks=Record<typeof LANDMARK_NAMES[number],Vec>;
export function defaultLandmarks(width:number,height:number):Landmarks{
 const coords=[[.5,.08],[.5,.25],[.5,.31],[.5,.56],[.4,.31],[.32,.43],[.27,.55],[.6,.31],[.68,.43],[.73,.55],[.44,.56],[.43,.74],[.42,.94],[.56,.56],[.57,.74],[.58,.94]];
 return Object.fromEntries(LANDMARK_NAMES.map((n,i)=>[n,{x:coords[i][0]*width,y:coords[i][1]*height}])) as Landmarks;
}
export function landmarkSkeleton(source:ImageItem,marks:Landmarks){
 if(source.skin||source.mesh)throw new Error('Choose an unbound image; keep the source original.');
 if(source.width*source.height>24000000)throw new Error('Use a source of at most 24 megapixels.');
 for(const n of LANDMARK_NAMES){const p=marks[n];if(!p||![p.x,p.y].every(Number.isFinite)||p.x<0||p.y<0||p.x>source.width||p.y>source.height)throw new Error('Place all landmarks inside the image.');}
 const rig=proLayer(source.name+' · guided rig','rig'),by=new Map<string,Bone>(),toWorld=(p:Vec)=>applyPoint(source.transform,p);
 const add=(name:string,parent:string|null,a:Vec,b:Vec)=>{if(Math.hypot(a.x-b.x,a.y-b.y)<Math.min(source.width,source.height)*.01)throw new Error('Separate adjacent joint landmarks before rigging.');const bone=addBone(rig.bones,parent?by.get(parent)!.id:null,toWorld(a),toWorld(b),{},{name,color:'#80cfc4',reach:.7});by.set(name,bone);};
 const m=marks,mid={x:(m.hip.x+m.chest.x)/2,y:(m.hip.y+m.chest.y)/2};
 add('Hip',null,m.hip,mid);add('Spine','Hip',mid,m.chest);add('Chest','Spine',m.chest,{x:(m.chest.x+m.neck.x)/2,y:(m.chest.y+m.neck.y)/2});add('Neck','Chest',by.get('Chest')?{x:(m.chest.x+m.neck.x)/2,y:(m.chest.y+m.neck.y)/2}:m.chest,m.neck);add('Head','Neck',m.neck,m.headTop);
 for(const s of ['L','R'] as const){add(`Upper arm ${s}`,'Chest',m[`shoulder${s}`],m[`elbow${s}`]);add(`Lower arm ${s}`,`Upper arm ${s}`,m[`elbow${s}`],m[`wrist${s}`]);add(`Hand ${s}`,`Lower arm ${s}`,m[`wrist${s}`],{x:m[`wrist${s}`].x,y:m[`wrist${s}`].y+source.height*.025});add(`Upper leg ${s}`,'Hip',m[`hip${s}`],m[`knee${s}`]);add(`Lower leg ${s}`,`Upper leg ${s}`,m[`knee${s}`],m[`ankle${s}`]);add(`Foot ${s}`,`Lower leg ${s}`,m[`ankle${s}`],{x:m[`ankle${s}`].x+source.width*.04,y:m[`ankle${s}`].y});}
 return{rig,by};
}
export function guidedImageRig(source:ImageItem,marks:Landmarks):{layers:Layer[];rigId:string}{
 const{rig,by}=landmarkSkeleton(source,marks),art=proLayer(source.name+' · guided image mesh'),m=marks;
 const image=structuredClone(source);image.id=newId();image.mesh={columns:12,rows:16};
 const points=gridPoints(image),head=by.get('Head')!,faceBottom=m.neck.y,faceTop=m.headTop.y,faceRadius=Math.abs(faceBottom-faceTop)*.7;
 image.skin={rigid:null,weights:points.map(p=>{
  if(p.y<=faceBottom&&p.y>=faceTop-source.height*.02&&Math.abs(p.x-m.neck.x)<=faceRadius)return[{bone:head.id,w:1}];
  const dot=makePathItem('weight',{closed:false,anchors:[makeAnchor(p.x,p.y)]},defaultStyle(null,null));return autoWeights(dot,image.transform,rig.bones)[0];
 })};art.keyframes[0].items=[image];rig.character=inferredDefinition(rig,[art.id]);return{layers:[art,rig],rigId:rig.id};
}
