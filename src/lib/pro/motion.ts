// Authored local motion + contact IK + fixed-step secondary dynamics. This is a
// bounded 2D animation prototype, not learned anatomy or a physics simulation.
import type {Doc,Keyframe,Layer,Vec,CharacterRole} from '$lib/core/types';
import {deformImage} from './mesh';
import {identity,multiply} from '$lib/core/mat';
import {makeRig} from '$lib/rig/bones';
import type {Item,Mat} from '$lib/core/types';
import {applyPoint} from '$lib/core/mat';
import {poseAt} from '$lib/render/frame';
import {characterLayers,characterPose,cloneCharacterLayers,limbChain,roleBone} from '$lib/rig/character';
import {originOf,poseOf,tipOf,worldMatrices,type Pose} from '$lib/rig/bones';
import {solveChain} from '$lib/rig/ik';
import {proCharacter,mirrorCharacter} from './character';
import {monotoneValue,cubicPose} from './interpolation';
import {assertFightClearance} from '$lib/rig/character-motion';
import {proBackground,impactLayer} from './scenery';
export type ProMotionKind='action'|'walk'|'run'|'jump'|'bridge';
export interface ProOptions{kind:ProMotionKind;duration:number;secondary:number;amount:number;sampling:1|2;from:number;to:number;background:boolean}
export interface ProTake{layers:Layer[];rigIds:string[];length:number;fps:number;report:{auditedTicks:number;maximumContactError:number;maximumIKError:number;maximumJointStep:number;secondaryPeak:number;milliseconds:number;warnings:string[]}}
export const DEFAULT_PRO_OPTIONS:ProOptions={kind:'action',duration:6,secondary:.65,amount:.7,sampling:1,from:0,to:24,background:true};
const smooth=(t:number)=>{const x=Math.max(0,Math.min(1,t));return x*x*x*(10+x*(-15+6*x));};
const ramp=(t:number,a:number,b:number)=>smooth((t-a)/(b-a));
export function secondaryStep(state:{angle:number;velocity:number},target:number,dt:number){
 // Semi-implicit Euler substeps <=1/120s make state independent of preview FPS.
 if(![state.angle,state.velocity,target,dt].every(Number.isFinite)||dt<0||dt>.2)throw new Error('Invalid secondary-motion step.');
 const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;let angle=state.angle,velocity=state.velocity;
 for(let i=0;i<n;i++){velocity+=(85*(target-angle)-15*velocity)*h;angle+=velocity*h;}
 return{angle,velocity};
}
interface Actor{layers:Layer[];rig:Layer;direction:number;unit:number;rest:Map<string,import('$lib/core/types').Mat>}
export function validateProOptions(doc:Doc,o:ProOptions){
 if(!['action','walk','run','jump','bridge'].includes(o.kind)||!Number.isFinite(o.duration)||o.duration<1||o.duration>10||o.kind==='action'&&o.duration<5||!Number.isFinite(o.secondary)||o.secondary<0||o.secondary>1||!Number.isFinite(o.amount)||o.amount<.2||o.amount>1||![1,2].includes(o.sampling)||typeof o.background!=='boolean'||!Number.isFinite(doc.fps)||doc.fps<1||doc.fps>60||Math.round(doc.fps*o.duration)>600)throw new Error('Use 1–10 seconds (action: 5–10), 20–100% motion, 0–100% follow-through, 1–60 FPS and at most 600 ticks.');
 if(doc.width<64||doc.height<64||doc.width>8192||doc.height>8192)throw new Error('Pro preview supports scenes from 64 to 8192 pixels; smaller display copies are used locally.');
}
function actor(layers:Layer[],id:string,direction=1):Actor{const rig=layers.find(l=>l.id===id)!;return{layers,rig,direction,unit:(limbChain(rig,'Leg','R').upper.length+limbChain(rig,'Leg','R').lower.length)/97,rest:worldMatrices(rig.bones,poseAt(rig,0))};}
function setAngle(a:Actor,pose:Pose,role:CharacterRole,radians:number){const b=roleBone(a.rig,role),lim=a.rig.character!.limits[b.id];pose[b.id]={...poseOf(pose,b.id),rotation:Math.max(lim?.min??-Math.PI,Math.min(lim?.max??Math.PI,radians)),scale:1,x:0,y:0};}
function footMotion(t:number,from:number,to:number,start:number,end:number,lift:number):Vec{const u=Math.max(0,Math.min(1,(t-start)/(end-start)));return{x:from+(to-from)*smooth(u),y:-lift*Math.sin(Math.PI*u)**2};}
export function proActorPose(a:Actor,t:number,kind:ProMotionKind,amount:number,reactor=false):{pose:Pose;contacts:{bone:string;target:Vec}[];ikError:number}{
 const {rig,unit:u,direction:dir}=a,base=poseAt(rig,0),pose:Pose=Object.fromEntries(rig.bones.map(b=>[b.id,{...poseOf(base,b.id)}])),hip=roleBone(rig,'hip'),legL=limbChain(rig,'Leg','L'),root=poseOf(base,hip.id),contacts:{bone:string;target:Vec}[]=[];
 let x=0,y=5*u,lean=0,phase=0,chest=0;const move=amount/.7;
 const curve=(times:number[],values:number[])=>monotoneValue(times,values,t);
 if(kind==='action'){
  x=(reactor?curve([0,.2,.27,.34,.44,.53,.61,.7,.82,1],[0,0,-8,-14,0,15,17,7,0,0]):curve([0,.1,.18,.25,.32,.4,.5,.58,.66,.8,1],[0,-5,14,40,39,15,5,-6,-9,0,0]))*u*move*dir;
  y+=(reactor?curve([0,.25,.32,.4,.54,.64,.78,1],[0,0,3,0,5,1,0,0]):curve([0,.12,.22,.3,.4,.54,.63,.8,1],[0,3,4,1,0,8,8,0,0]))*u*move;
  lean=(reactor?curve([0,.25,.31,.38,.51,.6,.7,1],[0,0,-10,-3,8,-5,0,0]):curve([0,.12,.23,.3,.4,.53,.61,.72,1],[0,-3,8,5,0,-12,-8,0,0]))*Math.PI/180*dir*move;
  // Load through the pelvis before the front foot moves, then let the chest
  // follow a beat later. Feet still use the same scene-space contact targets.
  const load=reactor?curve([0,.37,.43,.51,.59,.68,.76,1],[0,0,4,6,0,3,0,0]):curve([0,.055,.115,.19,.255,.34,.41,.5,.57,.68,.8,1],[0,0,7,4,0,3,0,0,4,0,0,0]);
  y+=load*u*move;
  chest=(reactor?curve([0,.25,.3,.39,.47,.57,.65,.75,1],[0,0,-8,0,-6,7,3,0,0]):curve([0,.075,.135,.205,.265,.32,.4,.53,.62,.75,1],[0,0,-9,-3,10,4,0,-6,-3,0,0]))*Math.PI/180*dir*move;
 }else if(kind==='walk'||kind==='run'){
  phase=t*(kind==='run'?5:3);x=phase*(kind==='run'?26:16)*u*amount*dir;y-=u*(kind==='run'?2:1)*Math.cos(phase*4*Math.PI);lean=(kind==='run'?6:2)*Math.PI/180*dir;
 }else if(kind==='jump'){
  const crouch=Math.sin(Math.PI*Math.min(1,t/.18)/2)*9*u*amount;
  if(t<.18)y+=crouch;else if(t<.78){const q=(t-.18)/.6;y+=9*u*amount*(1-ramp(q,0,.15))-55*u*amount*4*q*(1-q);}else y+=Math.sin((t-.78)/.22*Math.PI)*12*u*amount;
 }
 pose[hip.id]={...root,x:root.x+x,y:root.y+y,scale:1};
 setAngle(a,pose,'body',poseOf(base,roleBone(rig,'body').id).rotation+lean);
 if(kind==='action')setAngle(a,pose,'chest',poseOf(base,roleBone(rig,'chest').id).rotation+chest);
 // Keep the face readable while the shoulder line moves independently.
 setAngle(a,pose,'head',poseOf(base,roleBone(rig,'head').id).rotation-lean*.85-chest*.72);
 let ikError=0;
 const solve=(part:'Arm'|'Leg',side:'L'|'R',target:Vec,contact=false)=>{
  const {lower}=limbChain(rig,part,side),out=solveChain(rig.bones,pose,lower.id,{x:lower.length,y:0},target,{limit:2,memo:{side:dir}});Object.assign(pose,out);
  for(const b of rig.bones){const p=poseOf(pose,b.id),lim=rig.character!.limits[b.id];pose[b.id]={...p,rotation:lim?Math.max(lim.min,Math.min(lim.max,p.rotation)):p.rotation,scale:1,x:b.parent?0:p.x,y:b.parent?0:p.y};}
  const reached=tipOf(worldMatrices(rig.bones,pose).get(lower.id)!,lower);ikError=Math.max(ikError,Math.hypot(reached.x-target.x,reached.y-target.y));if(contact)contacts.push({bone:lower.id,target});
 };
 const legTargets:{side:'L'|'R';target:Vec;contact:boolean}[]=[];
 for(const side of ['L','R'] as const){
  const {lower}=limbChain(rig,'Leg',side),rest=tipOf(a.rest.get(lower.id)!,lower);let dx=0,dy=0,contact=true;
  if(kind==='action'){
   const advance=reactor?-12:30,first=footMotion(t,0,advance,reactor?.39:.12,reactor?.5:.24,12),back=footMotion(t,advance,0,reactor?.73:.67,reactor?.85:.83,10);
   const offset=side==='R'?(t<(reactor?.6:.5)?first:back):footMotion(t,0,reactor?-4:12,.22,.34,7);
   dx=offset.x*u*move*dir;dy=offset.y*u*move;contact=Math.abs(dy)<.05;
   // The counter is a controlled mid-height side kick, then replants.
   if(reactor&&side==='R'){const w=ramp(t,.48,.56)*(1-ramp(t,.61,.7));dx+=85*u*Math.min(move,1)*dir*w;dy-=65*u*Math.min(move,1)*w;if(w>.001)contact=false;}
   if(side==='L'&&t>.7){const restore=footMotion(t,reactor?-4:12,0,.73,.88,8);dx=restore.x*u*move*dir;dy=restore.y*u*move;contact=Math.abs(dy)<.05;}
  }else if(kind==='walk'||kind==='run'){
   const q=phase+(side==='L'?.5:0),cycle=Math.floor(q),f=q-cycle,stride=(kind==='run'?26:16)*u*amount,stance=kind==='run'?.42:.62;
   const start=cycle*stride,end=(cycle+1)*stride;
   dx=(f<stance?start:start+(end-start)*smooth((f-stance)/(1-stance)))*dir;
   dy=f<stance?0:-(Math.sin(Math.PI*(f-stance)/(1-stance))**2)*(kind==='run'?18:10)*u*amount;contact=f<stance;
  }else if(kind==='jump'&&t>=.18&&t<.78){dy=y-5*u-18*u*amount*Math.sin(Math.PI*(t-.18)/.6)**2;contact=false;}
  legTargets.push({side,target:{x:rest.x+dx,y:rest.y+dy},contact});
 }
 // Lower the pelvis before solving either leg so planted targets remain within
 // reach without stretching or moving an already solved support foot.
 let lowerBy=0;
 for(const entry of legTargets.filter(e=>e.contact)){
  const chain=limbChain(rig,'Leg',entry.side),origin=originOf(worldMatrices(rig.bones,pose).get(chain.upper.id)!),reach=(chain.upper.length+chain.lower.length)*.985,dx=entry.target.x-origin.x;
  if(Math.abs(dx)<reach){const vertical=Math.sqrt(reach*reach-dx*dx);lowerBy=Math.max(lowerBy,entry.target.y-origin.y-vertical);}
 }
 if(lowerBy>0)pose[hip.id]={...pose[hip.id],y:pose[hip.id].y+Math.min(lowerBy,30*u)};
 for(const {side,target,contact} of legTargets){
  solve('Leg',side,target,contact);
  const foot=roleBone(rig,`foot${side}`),m=worldMatrices(rig.bones,pose).get(foot.id)!,old=a.rest.get(foot.id)!,delta=Math.atan2(old[1],old[0])-Math.atan2(m[1],m[0]);setAngle(a,pose,`foot${side}`,poseOf(pose,foot.id).rotation+Math.atan2(Math.sin(delta),Math.cos(delta)));
 }
 for(const side of ['L','R'] as const){
  const {upper,lower}=limbChain(rig,'Arm',side),origin=originOf(worldMatrices(rig.bones,pose).get(upper.id)!),reach=upper.length+lower.length;
  if(kind==='action'){
   const strike=!reactor&&side==='R'?ramp(t,.19,.255)*(1-ramp(t,.29,.37)):0;
   const reaction=reactor?ramp(t,.275,.32)*(1-ramp(t,.33,.42)):0;
   const windup=!reactor&&side==='R'?ramp(t,.08,.15)*(1-ramp(t,.165,.22)):0;
   const brace=reactor?ramp(t,.215,.285)*(1-ramp(t,.34,.43)):0;
   const balance=reactor?ramp(t,.465,.55)*(1-ramp(t,.62,.71)):0;
   const guard=side==='L'?.11*strike+.1*balance:0;
   solve('Arm',side,{x:origin.x+dir*reach*(.42+.47*strike-.29*windup-.1*brace-guard),
    y:origin.y+reach*(.17+.1*reaction+.08*windup-.15*brace+.12*balance)+(side==='L'?7*u:0)});
  }else{
   const swing=Math.sin(phase*2*Math.PI+(side==='L'?Math.PI:0));setAngle(a,pose,`upperArm${side}`,(kind==='run'?27:15)*Math.PI/180*swing*amount*dir);setAngle(a,pose,`lowerArm${side}`,-(kind==='run'?60:12)*Math.PI/180*dir);
  }
 }
 characterPose(rig.bones,rig.character!,pose);return{pose,contacts,ikError};
}
export async function generateProTake(doc:Doc,options:ProOptions,signal:AbortSignal,progress:(done:number,total:number,label:string)=>void=()=>{},sourceRig?:string):Promise<ProTake>{
 validateProOptions(doc,options);const started=performance.now(),deadline=started+60000,actors:Actor[]=[],length=Math.round(doc.fps*options.duration);
 const check=()=>{if(signal.aborted)throw new DOMException('Pro generation cancelled','AbortError');if(performance.now()>deadline)throw new Error('Pro generation exceeded 60 seconds. Use a smaller scene or shorter study.');};check();
 if(options.kind==='action'){
  for(const [i,dir]of[[0,1],[1,-1]]){const d=proCharacter(640,360),copy=cloneCharacterLayers(d.layers,d.rigId,{x:doc.width*.41-320*Math.min(doc.width/640,doc.height/360)*.85+(i?doc.width*.18:0),y:doc.height*.93-316.8*Math.min(doc.width/640,doc.height/360)*.85},Math.min(doc.width/640,doc.height/360)*.85);
   if(dir<0)mirrorCharacter(copy.layers,doc.width*.59);const a=actor(copy.layers,copy.rigId,dir);a.rig.name=i?'Ren · Pro reaction rig':'Aki · Pro action rig';for(const l of copy.layers)l.name=l.name.replace('Aki',i?'Ren':'Aki');actors.push(a);}
 }else{
  if(!sourceRig)throw new Error('Choose a prepared character rig.');const copy=cloneCharacterLayers(characterLayers(doc,sourceRig),sourceRig);actors.push(actor(copy.layers,copy.rigId));
 }
 let from=0,to=length-1;if(options.kind==='bridge'){
  from=options.from;to=options.to;const rig=actors[0].rig;if(!Number.isInteger(from)||!Number.isInteger(to)||to<=from||to-from>=600||!rig.keyframes.some(k=>k.frame===from)||!rig.keyframes.some(k=>k.frame===to))throw new Error('Choose two existing pose-key ticks within 600 ticks.');
 }
 let maximumContactError=0,maximumIKError=0,maximumJointStep=0,secondaryPeak=0;const generated=actors.map(()=>[] as Keyframe[]),previous=actors.map(()=>null as Map<string,Vec>|null),spring=actors.map(()=>new Map<string,{angle:number;velocity:number}>());
 for(let f=from;f<=to;f++){
  check();const t=(f-from)/Math.max(1,to-from);
  for(let i=0;i<actors.length;i++){
   const a=actors[i],result=options.kind==='bridge'?{pose:cubicPose(a.rig.keyframes,f),contacts:[],ikError:0}:proActorPose(a,t,options.kind,options.amount,i===1),p=result.pose;
   const root=roleBone(a.rig,'hip'),dx=poseOf(p,root.id).x-(f===from?poseOf(p,root.id).x:poseOf(generated[i].at(-1)!.pose,root.id).x);
   for(const b of a.rig.bones.filter(b=>/Pro (hair|coat) follow-through/.test(b.name))){
    const state=spring[i].get(b.id)??{angle:0,velocity:0},target=Math.max(-.22,Math.min(.22,-dx/a.unit*.055*doc.fps/24*options.secondary)),next=secondaryStep(state,target,1/doc.fps);spring[i].set(b.id,next);const limit=a.rig.character!.limits[b.id],angle=Math.max(limit.min,Math.min(limit.max,next.angle));p[b.id]={rotation:angle,x:0,y:0,scale:1};secondaryPeak=Math.max(secondaryPeak,Math.abs(angle));
   }
   characterPose(a.rig.bones,a.rig.character!,p,doc);if(options.kind==='action')assertFightClearance(a.rig,p);maximumIKError=Math.max(maximumIKError,result.ikError);
   const meshes:{image:import('$lib/core/types').ImageItem;parent:Mat}[]=[];
   const visit=(items:Item[],parent:Mat)=>{for(const item of items){if(item.type==='image'&&item.mesh)meshes.push({image:item,parent});if(item.type==='group'&&!item.skin?.rigid)visit(item.children,multiply(parent,item.transform));}};
   for(const l of a.layers)if(l.type==='normal')visit(l.keyframes[0].items,identity());
   if(meshes.length){const r=makeRig(a.rig.bones,p);for(const entry of meshes)deformImage(entry.image,entry.parent,r);}
   const world=worldMatrices(a.rig.bones,p),points=new Map(a.rig.bones.map(b=>[b.id,tipOf(world.get(b.id)!,b)]));
   for(const c of result.contacts){const q=points.get(c.bone)!;maximumContactError=Math.max(maximumContactError,Math.hypot(q.x-c.target.x,q.y-c.target.y));}
   if(previous[i])for(const[id,q]of points){const old=previous[i]!.get(id)!;maximumJointStep=Math.max(maximumJointStep,Math.hypot(q.x-old.x,q.y-old.y));}previous[i]=points;
   generated[i].push({frame:f,items:[],pose:p,tween:{ease:'linear'},label:options.kind==='action'?(t<.15?'Anticipation':t<.28?'Advance / strike':t<.4?'Impact / reaction':t<.7?'Counter / evade':'Recover / settle'):'Pro '+options.kind});
  }
  progress(f-from+1,to-from+1,'Solving contacts and secondary motion');if((f-from)%4===0)await new Promise<void>(r=>setTimeout(r,0));
 }
 const layers:Layer[]=[];
 for(let i=0;i<actors.length;i++){
  const a=actors[i];a.rig.keyframes=options.kind==='bridge'?[...a.rig.keyframes.filter(k=>k.frame<from),...generated[i],...a.rig.keyframes.filter(k=>k.frame>to)]:generated[i];
  if(a.rig.keyframes.length>600)throw new Error('The resulting rig would exceed 600 editable keys.');a.rig.keyframes.at(-1)!.tween=null;for(const l of a.layers)l.length=Math.max(options.kind==='bridge'?l.length:1,to+1);layers.push(...a.layers);
 }
 if(options.kind==='action'&&options.background)layers.unshift(...proBackground(doc.width,doc.height,to+1));
 if(options.kind==='action')layers.push(impactLayer(doc.width,doc.height,to+1));
 check();return{layers,rigIds:actors.map(a=>a.rig.id),length:Math.max(...layers.map(l=>l.length)),fps:doc.fps,report:{auditedTicks:to-from+1,maximumContactError,maximumIKError,maximumJointStep,secondaryPeak,milliseconds:performance.now()-started,warnings:[
  'Original local 2D study; natural motion and production anatomy are not certified.',
  'Weighted vector outlines bend continuously. Extreme bends can pinch; image meshes can fold, stretch or expose seams.',
  'Faces remain rigid in this view; new expressions, turns, hidden surfaces and garment collisions are not generated.',
  'Planted-foot targets are audited at every scene tick. Reach/limit errors are reported, not hidden.',
  'Fight timing is authored, not automatic opponent understanding or collision/force physics.',
  'Hair and coat use bounded spring follow-through, not full strand/cloth dynamics.',
  ...(options.sampling===2?['Contact-sensitive output uses every-tick keys even when draft playback is selected.']:[]),
 ]}};
}
