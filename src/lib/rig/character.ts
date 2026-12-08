// Original profile adapter over existing v1 bones/skins/layers, not a new engine.
import type {Bone,CharacterDefinition,CharacterRole,Doc,Item,JointLimit,Layer,Symbol,Vec} from '$lib/core/types';
import {gridPoints} from '$lib/pro/mesh';
import {newId} from '$lib/core/ids';
import {eachItem,walkItems} from '$lib/core/library';
import {multiply,scale,translate} from '$lib/core/mat';
import {boundBones} from './skin';
import {chainToRoot,type Pose} from './bones';
export const CHARACTER_ROLES:{id:CharacterRole;label:string;name:string}[]=[
 {id:'hip',label:'Body root / hip',name:'Hip'},{id:'body',label:'Body / spine',name:'Spine'},{id:'chest',label:'Chest',name:'Chest'},{id:'neck',label:'Neck',name:'Neck'},{id:'head',label:'Head',name:'Head'},
 ...(['L','R'] as const).flatMap(s=>[
  {id:`upperArm${s}` as CharacterRole,label:`Upper arm ${s}`,name:`Upper arm ${s}`},{id:`lowerArm${s}` as CharacterRole,label:`Lower arm ${s}`,name:`Lower arm ${s}`},{id:`hand${s}` as CharacterRole,label:`Hand ${s}`,name:`Hand ${s}`},
  {id:`upperLeg${s}` as CharacterRole,label:`Upper leg ${s}`,name:`Upper leg ${s}`},{id:`lowerLeg${s}` as CharacterRole,label:`Lower leg ${s}`,name:`Lower leg ${s}`},{id:`foot${s}` as CharacterRole,label:`Foot ${s}`,name:`Foot ${s}`}
 ])
];
export const CHARACTER_LIMITS={bones:64,items:500,keys:600,profiles:24,samples:480,points:20000};
export function defaultJointLimit(role?:CharacterRole):JointLimit{
 const degrees=role?.startsWith('lower')?[-135,0]:role==='head'?[-35,35]:role==='hip'||role==='body'||role==='chest'||role==='neck'?[-20,20]:role?.startsWith('upperLeg')?[-60,60]:role?.startsWith('foot')?[-45,45]:[-90,90];
 return {min:degrees[0]*Math.PI/180,max:degrees[1]*Math.PI/180};
}
export function inferredDefinition(rig:Layer,artworkLayers:string[]):CharacterDefinition{
 const roles:CharacterDefinition['roles']={};for(const r of CHARACTER_ROLES){const b=rig.bones.find(b=>b.name===r.name);if(b)roles[r.id]=b.id;}
 const limits:Record<string,JointLimit>={};for(const b of rig.bones)limits[b.id]=defaultJointLimit(CHARACTER_ROLES.find(r=>roles[r.id]===b.id)?.id);
 return {version:1,roles,limits,artworkLayers:[...artworkLayers]};
}
export function assertJointLimit(limit:JointLimit){
 if(!limit||!Number.isFinite(limit.min)||!Number.isFinite(limit.max)||limit.min>0||limit.max<0||limit.min< -Math.PI||limit.max>Math.PI||limit.max-limit.min>Math.PI+1e-9)throw new Error('Joint limits must include rest (0°), lie within ±180° and span at most 180° so native in-betweens stay inside the limits.');
}
export function validateSkeleton(bones:Bone[],maximum=CHARACTER_LIMITS.bones){
 if(!Array.isArray(bones)||!bones.length||bones.length>Math.min(128,maximum))throw new Error(`A character needs 1–${Math.min(128,maximum)} native bones.`);
 const ids=new Set(bones.map(b=>b.id));if(ids.size!==bones.length||bones.some(b=>typeof b.id!=='string'||!b.id))throw new Error('Character bone IDs must be unique.');
 for(const b of bones){
  if(![b.x,b.y,b.length,b.rotation,b.radius,...(b.bind??[])].every(Number.isFinite)||b.length<=.001||b.length>100000||b.radius<0||b.bind?.length!==6||Math.abs(b.bind[0]*b.bind[3]-b.bind[1]*b.bind[2])<1e-9)throw new Error('A character bone has invalid or singular geometry.');
  if(b.parent&&!ids.has(b.parent))throw new Error('A character cannot depend on another rig’s parent bone.');
  const seen=new Set<string>();let at:Bone|undefined=b;while(at){if(seen.has(at.id))throw new Error('The character skeleton contains a parent loop.');seen.add(at.id);at=bones.find(x=>x.id===at!.parent);}
 }
}
function inspectArtwork(items:Item[],ids:Set<string>,budget:{items:number;points:number},depth=0){
 if(!Array.isArray(items)||depth>12)throw new Error('Character groups must be valid and at most 12 levels deep.');
 for(const item of items){
  if(!item||!['group','path','image','text'].includes(item.type))throw new Error('Character profiles support editable paths, text, PNG/JPEG cutouts and groups. Break symbol instances apart first.');
  if(++budget.items>CHARACTER_LIMITS.items)throw new Error('Character profiles support at most 500 artwork items.');
  if(typeof item.id!=='string'||!Array.isArray(item.transform)||item.transform.length!==6||!item.transform.every(Number.isFinite)||Math.abs(item.transform[0]*item.transform[3]-item.transform[1]*item.transform[2])<1e-9||!Number.isFinite(item.opacity)||item.opacity<0||item.opacity>1)throw new Error('A character artwork item has invalid or singular geometry/opacity.');
  if(item.skin){if(!Array.isArray(item.skin.weights)||item.skin.rigid&&!ids.has(item.skin.rigid))throw new Error('Character artwork refers to another skeleton.');for(const row of item.skin.weights){if(!Array.isArray(row)||row.length>4||row.some(w=>!w||!ids.has(w.bone)||!Number.isFinite(w.w)||w.w<0||w.w>1))throw new Error('Invalid character skin weights.');}}
  if(item.type==='group')inspectArtwork(item.children,ids,budget,depth+1);
  else if(item.type==='path'){
   if(!item.path||!Array.isArray(item.subpaths)||!item.style||!Number.isFinite(item.style.width)||item.style.width<0)throw new Error('A character path or style is invalid.');
   for(const path of [item.path,...item.subpaths]){if(!path||!Array.isArray(path.anchors)||typeof path.closed!=='boolean')throw new Error('A character contour is invalid.');for(const a of path.anchors){if(!a||![a.x,a.y,a.ix,a.iy,a.ox,a.oy].every(Number.isFinite)||!['corner','smooth','symmetric'].includes(a.kind))throw new Error('A character anchor is invalid.');if(++budget.points>CHARACTER_LIMITS.points)throw new Error('Character artwork exceeds 20000 editable anchors.');}}
   for(const paint of [item.style.fill,item.style.stroke])if(paint&&(!['solid','linear','radial'].includes(paint.type)||paint.type==='solid'&&(typeof paint.color!=='string'||!Number.isFinite(paint.alpha))||paint.type!=='solid'&&(!Array.isArray(paint.stops)||paint.stops.some(s=>!s||typeof s.color!=='string'||![s.t,s.alpha].every(Number.isFinite)))))throw new Error('A character paint is invalid.');
  }else if(item.type==='image'){if(item.mesh){const points=gridPoints(item);if(!item.skin||item.skin.rigid||item.skin.weights.length!==points.length||item.skin.weights.some(row=>Math.abs(row.reduce((n,w)=>n+w.w,0)-1)>1e-5))throw new Error('Image mesh weights must match its grid and sum to one.');if(item.mesh.vertices)throw new Error('Profiles must store original mesh geometry, not resolved preview vertices.');}if(!Number.isFinite(item.width)||!Number.isFinite(item.height)||item.width<=0||item.height<=0)throw new Error('A character image has invalid dimensions.');}
  else if(item.type==='text'&&(typeof item.text!=='string'||item.text.length>20000||typeof item.font!=='string'||!Number.isFinite(item.size)||item.size<=0||!Number.isFinite(item.weight)||!Number.isFinite(item.lineHeight)||item.lineHeight<=0||!Number.isFinite(item.spacing)||!['left','center','right'].includes(item.align)))throw new Error('A character text item is invalid or exceeds its budget.');
 }
}
function owned(item:Item,ids:Set<string>,inherited=false,rigid=false):boolean{
 const skin=item.skin;
 if(skin?.rigid)return ids.has(skin.rigid);
 if(skin&&skin.weights.length)return !rigid&&skin.weights.every(row=>row.length>0&&row.every(w=>ids.has(w.bone)&&Number.isFinite(w.w)&&w.w>=0));
 if(item.type==='group')return item.children.length>0&&item.children.every(child=>owned(child,ids,inherited,rigid));
 return inherited;
}
export function characterLayers(doc:Doc,rigId:string,requireRigid=false):Layer[]{
 const rig=doc.layers.find(l=>l.id===rigId),def=rig?.character;
 if(!rig||rig.type!=='rig'||!def||def.version!==1)throw new Error('Choose a configured character rig.');
 if(def.sourceAssets&&(!Array.isArray(def.sourceAssets)||def.sourceAssets.length>128||def.sourceAssets.some(id=>typeof id!=='string'||!doc.assets[id])))throw Error('Character originals are missing or invalid. Preserve the source project.');
 validateSkeleton(rig.bones,def.universal?.version===1?128:CHARACTER_LIMITS.bones);
 const ids=new Set(rig.bones.map(b=>b.id)),roleIds=Object.values(def.roles??{});
 if(roleIds.some(id=>!ids.has(id))||new Set(roleIds).size!==roleIds.length)throw new Error('Character roles must name distinct bones in this rig.');
 if(!def.roles.hip||!def.roles.head)throw new Error('Map at least the hip and head roles before using a character.');
 if(rig.bones.find(b=>b.id===def.roles.hip)?.parent)throw new Error('The mapped hip must be a root bone.');
 const parentRoles:Partial<Record<CharacterRole,CharacterRole>>={body:'hip',chest:'body',neck:'chest',head:'hip',upperArmL:'chest',upperArmR:'chest',lowerArmL:'upperArmL',lowerArmR:'upperArmR',handL:'lowerArmL',handR:'lowerArmR',upperLegL:'hip',upperLegR:'hip',lowerLegL:'upperLegL',lowerLegR:'upperLegR',footL:'lowerLegL',footR:'lowerLegR'};
 for(const[role,parent]of Object.entries(parentRoles)){const id=def.roles[role as CharacterRole],ancestor=def.roles[parent];if(id&&ancestor&&!chainToRoot(rig.bones,id).slice(1).some(b=>b.id===ancestor))throw new Error('The mapped character roles do not follow the expected connected hierarchy.');}

 for(const [id,limit] of Object.entries(def.limits??{})){if(!ids.has(id))throw new Error('A joint limit refers to a missing bone.');assertJointLimit(limit);}
 if(!Array.isArray(def.artworkLayers)||!def.artworkLayers.length||new Set(def.artworkLayers).size!==def.artworkLayers.length)throw new Error('The character needs distinct artwork layers.');
 const art=def.artworkLayers.map(id=>doc.layers.find(l=>l.id===id));
 if(art.some(l=>!l||l.type!=='normal'))throw new Error('A character artwork layer is missing.');
 const layers=[...art as Layer[],rig],budget={items:0,points:0};
 for(const layer of layers){
  if(!Number.isInteger(layer.length)||layer.length<1||layer.length>100000||!Array.isArray(layer.keyframes)||!layer.keyframes.length||layer.keyframes.length>CHARACTER_LIMITS.keys)throw new Error('Character layer timing exceeds the supported budget.');
  let previous=-1;for(const key of layer.keyframes){if(!Number.isInteger(key.frame)||key.frame<=previous||key.frame>=layer.length||previous===-1&&key.frame!==0)throw new Error('Character keyframes need ordered valid scene ticks starting at zero.');previous=key.frame;}
 }
 for(const layer of art as Layer[])for(const key of layer.keyframes){
  inspectArtwork(key.items,ids,budget);
  if(!key.items.length||!key.items.every(item=>owned(item,ids,false,requireRigid)))throw new Error(requireRigid?'Automatic character takes need rigidly bound cutouts; smooth skin can distort faces or clothing. Existing smooth-rig tools remain available.':'Separate character artwork from unrelated/unbound drawings before saving or generating a character.');
  walkItems(key.items,item=>{

   if([...boundBones(item)].some(id=>!ids.has(id)))throw new Error('Character artwork refers to another skeleton.');
   if(item.type==='image'&&doc.assets[item.asset]?.type!=='image')throw new Error('A character image asset is missing.');
   if(!Array.isArray(item.transform)||item.transform.length!==6||!item.transform.every(Number.isFinite))throw new Error('A character item has invalid geometry.');
  });
 }
 return layers;
}
export function artworkForRig(layers:Layer[],rig:Layer):string[]{
 const ids=new Set(rig.bones.map(b=>b.id));return layers.filter(l=>l.type==='normal'&&l.keyframes.some(k=>k.items.some(i=>[...boundBones(i)].some(id=>ids.has(id))))).map(l=>l.id);
}
// Renew every reference together, including skins/poses/roles. Existing copySymbol
// is unchanged; editable character insertion needs unique global bone IDs.
export function cloneCharacterLayers(layers:Layer[],rigId:string,offset:Vec={x:0,y:0},factor=1):{layers:Layer[];rigId:string}{
 if(![offset.x,offset.y,factor].every(Number.isFinite)||factor<.05||factor>20)throw new Error('Use a finite character placement.');
 const copies=JSON.parse(JSON.stringify(layers)) as Layer[],layerIds=new Map(layers.map(l=>[l.id,newId()])),boneIds=new Map(layers.flatMap(l=>l.bones.map(b=>[b.id,newId()] as const))),itemIds=new Map<string,string>();
 for(const l of copies){
  l.id=layerIds.get(l.id)!;l.parent=l.parent?layerIds.get(l.parent)??null:null;l.visible=true;l.locked=false;
  for(const b of l.bones){b.id=boneIds.get(b.id)!;b.parent=b.parent?boneIds.get(b.parent)??null:null;if(!b.parent){b.x=b.x*factor+offset.x;b.y=b.y*factor+offset.y;}else{b.x*=factor;b.y*=factor;}b.length*=factor;b.radius*=factor;b.bind[4]=b.bind[4]*factor+offset.x;b.bind[5]=b.bind[5]*factor+offset.y;}
  for(const k of l.keyframes){
   k.pose=Object.fromEntries(Object.entries(k.pose).map(([id,p])=>[boneIds.get(id)??id,{...p,x:p.x*factor,y:p.y*factor}]));
   for(const item of k.items)item.transform=multiply(multiply(translate(offset.x,offset.y),scale(factor)),item.transform);
   walkItems(k.items,item=>{if(!itemIds.has(item.id))itemIds.set(item.id,newId());item.id=itemIds.get(item.id)!;if(item.skin){if(item.skin.rigid)item.skin.rigid=boneIds.get(item.skin.rigid)??item.skin.rigid;for(const row of item.skin.weights)for(const w of row)w.bone=boneIds.get(w.bone)??w.bone;}});
  }
  if(l.character){if(l.character.universal){l.character.universal.semantics=Object.fromEntries(Object.entries(l.character.universal.semantics).map(([r,id])=>[r,boneIds.get(id)??id]));l.character.universal.sockets=l.character.universal.sockets.map(s=>({...s,joint:boneIds.get(s.joint)??s.joint,point:{x:s.point.x*factor,y:s.point.y*factor}}));}l.character.roles=Object.fromEntries(Object.entries(l.character.roles).map(([role,id])=>[role,boneIds.get(id)!]));l.character.limits=Object.fromEntries(Object.entries(l.character.limits).map(([id,limit])=>[boneIds.get(id)!,limit]));l.character.artworkLayers=l.character.artworkLayers.map(id=>layerIds.get(id)!);}
 }
 return{layers:copies,rigId:layerIds.get(rigId)!};
}
export function profileSymbol(doc:Doc,rigId:string,name:string):Symbol{
 const clean=name.trim();if(!clean||clean.length>80)throw new Error('Use a character profile name of 1–80 characters.');
 const source=characterLayers(doc,rigId),copy=cloneCharacterLayers(source,rigId),id=newId();
 copy.layers.find(l=>l.id===copy.rigId)!.character!.profileId=id;
 return{id,name:clean,kind:'graphic',character:{version:1,rigLayer:copy.rigId,canvas:{width:doc.width,height:doc.height}},layers:copy.layers};
}
export function profileRig(profile:Symbol):Layer{
 const rig=profile.layers.find(l=>l.id===profile.character?.rigLayer);
 if(profile.character?.version!==1||!rig?.character)throw new Error('This symbol is not a saved character profile.');return rig;
}
export function characterPose(bones:Bone[],definition:CharacterDefinition,pose:Pose,bounds?:{width:number;height:number}):Pose{
 const ids=new Set(bones.map(b=>b.id));
 for(const [id,p] of Object.entries(pose)){
  if(!ids.has(id)||![p.rotation,p.x,p.y,p.scale].every(Number.isFinite)||Math.abs(p.scale-1)>1e-9)throw new Error('Character motion requires finite native poses with scale fixed at 1; no limb stretching is allowed.');
  const bone=bones.find(b=>b.id===id)!;
  if(bone.parent&&(Math.abs(p.x)>1e-9||Math.abs(p.y)>1e-9))throw new Error('Child-joint translation is disabled to keep the skeleton connected.');
  const limit=definition.limits[id]??defaultJointLimit();if(p.rotation<limit.min-1e-8||p.rotation>limit.max+1e-8)throw new Error(`Joint ${bone.name} exceeds its configured limits. Review the pose or limits; no take was applied.`);
  if(bounds&&(Math.abs(p.x)>bounds.width*2||Math.abs(p.y)>bounds.height*2))throw new Error('Root movement exceeds twice the scene size.');
 }
 return pose;
}
export function roleBone(rig:Layer,role:CharacterRole):Bone{
 const id=rig.character?.roles[role],b=rig.bones.find(b=>b.id===id);if(!b)throw new Error(`Map the ${CHARACTER_ROLES.find(r=>r.id===role)?.label??role} role first.`);return b;
}
export function limbChain(rig:Layer,part:'Arm'|'Leg',side:'L'|'R'):{upper:Bone;lower:Bone}{
 const upper=roleBone(rig,`upper${part}${side}` as CharacterRole),lower=roleBone(rig,`lower${part}${side}` as CharacterRole);
 if(lower.parent!==upper.id||Math.abs(lower.x-upper.length)>.01||Math.abs(lower.y)>.01)throw new Error(`The ${part.toLowerCase()} ${side} must be a connected two-bone chain for length-preserving IK.`);
 return{upper,lower};
}
