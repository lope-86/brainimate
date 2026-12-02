// Original bounded procedural studies and pose bridges using the existing IK and
// tween engine. No image synthesis, body-part detection or learned motion model.
import type {CharacterRole,Doc,Keyframe,Layer,Vec} from '$lib/core/types';
import {applyPoint} from '$lib/core/mat';
import {tweenPose} from '$lib/anim/tween';
import {applyEase} from '$lib/anim/easing';
import {poseAt} from '$lib/render/frame';
import {poseOf,segmentDistance,tipOf,worldMatrices,type Pose} from './bones';
import {solveChain} from './ik';
import {CHARACTER_LIMITS,characterLayers,characterPose,defaultJointLimit,limbChain,roleBone} from './character';
export type CharacterMotionKind='walk'|'run'|'jump'|'jab'|'kick'|'bridge';
export interface CharacterMotionOptions {kind:CharacterMotionKind;duration:number;cycles:number;strength:number;travel:boolean;step:1|2|4;from:number;to:number;ease:'linear'|'inout'}
export const MOTION_STUDIES:{id:CharacterMotionKind;label:string}[]=[{id:'walk',label:'Walk · procedural contact study'},{id:'run',label:'Run · procedural contact study'},{id:'jump',label:'Jump · anticipation / flight / landing'},{id:'jab',label:'Guard / jab / recover · Experimental'},{id:'kick',label:'Guard / kick / recover · Experimental'},{id:'bridge',label:'In-betweens between existing pose keys'}];
export interface CharacterMotionPlan {rig:Layer;layers:Layer[];options:CharacterMotionOptions;from:number;to:number;ticks:number[];length:number;width:number;height:number}
export interface MotionPose {pose:Pose;contacts:{bone:string;target:Vec}[];ikError:number}
export interface CharacterTake {plan:CharacterMotionPlan;layers:Layer[];report:{samples:number;auditedTicks:number;maximumContactError:number;maximumStep:number;warnings:string[]}}
export function planCharacterMotion(doc:Doc,rigId:string,options:CharacterMotionOptions):CharacterMotionPlan{
 const layers=characterLayers(doc,rigId,true),rig=layers.find(l=>l.id===rigId)!;
 if(!Number.isFinite(doc.fps)||doc.fps<1||doc.fps>60)throw new Error('Character studies support scene rates from 1–60 FPS; other editor/export features keep their existing limits.');
 if(!MOTION_STUDIES.some(m=>m.id===options.kind)||!Number.isFinite(options.duration)||options.duration<.5||options.duration>8||!Number.isInteger(options.cycles)||options.cycles<1||options.cycles>8||!Number.isFinite(options.strength)||options.strength<.1||options.strength>1||![1,2,4].includes(options.step)||typeof options.travel!=='boolean'||!['linear','inout'].includes(options.ease))throw new Error('Use 0.5–8 seconds, 1–8 cycles, 10–100% movement and supported sampling/easing.');
 const fight=options.kind==='jab'||options.kind==='kick';
 if((fight||options.kind==='jump')&&options.cycles/options.duration>1||options.kind==='walk'&&options.cycles/options.duration>2||options.kind==='run'&&options.cycles/options.duration>3)throw new Error('Slow this study down: at most 1 jump/drill, 2 walk cycles or 3 run cycles per second.');
 let from=0,to=Math.max(1,Math.round(doc.fps*options.duration))-1,length=to+1;
 if(options.kind==='bridge'){
  from=options.from;to=options.to;length=rig.length;
  if(!Number.isInteger(from)||!Number.isInteger(to)||to<=from||!rig.keyframes.some(k=>k.frame===from)||!rig.keyframes.some(k=>k.frame===to))throw new Error('Choose two existing pose key ticks in ascending order.');
  characterPose(rig.bones,rig.character!,poseAt(rig,from),doc);characterPose(rig.bones,rig.character!,poseAt(rig,to),doc);
 }else{
  if(layers.some(l=>l.type==='normal'&&(l.keyframes.length!==1||l.keyframes[0].frame!==0||l.keyframes[0].tween)))throw new Error('Procedural studies need static rigid cutouts. Keep animated artwork in the editor or use an existing-pose bridge.');
  characterPose(rig.bones,rig.character!,poseAt(rig,0),doc);
  for(const side of ['L','R'] as const){limbChain(rig,'Leg',side);limbChain(rig,'Arm',side);}
  for(const role of ['body','head','footL','footR','handL','handR'] as CharacterRole[])roleBone(rig,role);
 }
 if(to-from+1>CHARACTER_LIMITS.samples)throw new Error('A character take can audit at most 480 scene ticks. Shorten the interval or use a lower scene rate.');
 const ticks=[];for(let t=from;t<=to;t+=options.step)ticks.push(t);if(ticks.at(-1)!==to)ticks.push(to);
 if(options.kind==='bridge'&&rig.keyframes.filter(k=>k.frame<from||k.frame>to).length+ticks.length>CHARACTER_LIMITS.keys)throw new Error('The resulting rig would exceed 600 editable pose keys.');
 return{rig,layers,options:{...options},from,to,ticks,length,width:doc.width,height:doc.height};
}
const smooth=(t:number)=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);};
export function characterMotionPose(plan:CharacterMotionPlan,frame:number):MotionPose{
 const {rig,options:o}=plan,def=rig.character!,base=poseAt(rig,0),t=(frame-plan.from)/Math.max(1,plan.to-plan.from);
 if(o.kind==='bridge'){const a=poseAt(rig,plan.from),b=poseAt(rig,plan.to);return{pose:t===0?structuredClone(a):t===1?structuredClone(b):tweenPose(a,b,applyEase(o.ease,t)),contacts:[],ikError:0};}
 let pose:Pose=Object.fromEntries(rig.bones.map(b=>[b.id,{...poseOf(base,b.id)}]));
 const set=(role:CharacterRole,degrees:number)=>{const b=roleBone(rig,role),limit=def.limits[b.id]??defaultJointLimit(role);pose[b.id]={...poseOf(pose,b.id),rotation:Math.max(limit.min,Math.min(limit.max,degrees*Math.PI/180))};};
 const offset=(role:CharacterRole,degrees:number)=>set(role,poseOf(base,roleBone(rig,role).id).rotation*180/Math.PI+degrees);
 const root=roleBone(rig,'hip'),rootBase=poseOf(base,root.id),leg=limbChain(rig,'Leg','R'),legLength=leg.upper.length+leg.lower.length;
 const phase=t*o.cycles,p=phase-Math.floor(phase),s=o.strength,isRun=o.kind==='run',stance=isRun?.35:.6;
 const stride=legLength*(isRun?.65:.32)*s,travel=(o.kind==='walk'||o.kind==='run')&&o.travel?stride/stance*phase:0;
 const baseDrop=o.kind==='run'?legLength*(.02+.08*s*s):legLength*(o.kind==='jab'||o.kind==='kick'?.04:.025);
 let rootY=baseDrop;
 if(o.kind==='walk'||o.kind==='run')rootY-=legLength*(isRun?.015:.012)*s*(.5-.5*Math.cos(phase*4*Math.PI));
 const pulse=Math.sin(Math.PI*p)**2;
 if(o.kind==='jump'){
  if(p<.16)rootY+=legLength*.15*s*Math.sin(p/.16*Math.PI/2);
  else if(p<.8){const u=(p-.16)/.64;rootY+=legLength*.15*s*(1-smooth(u*4))-legLength*.8*s*4*u*(1-u);}
  else rootY+=legLength*.18*s*Math.sin((p-.8)/.2*Math.PI);
 }
 pose[root.id]={...rootBase,x:rootBase.x+travel,y:rootBase.y+rootY,scale:1};
 offset('body',(isRun?6:2)*s*Math.sin(phase*2*Math.PI));offset('head',-(isRun?6:2)*s*Math.sin(phase*2*Math.PI));
 const rest=worldMatrices(rig.bones,base),contacts:MotionPose['contacts']=[];let ikError=0;
 const constrain=()=>{for(const b of rig.bones){const q=poseOf(pose,b.id),limit=def.limits[b.id]??defaultJointLimit();pose[b.id]={rotation:Math.max(limit.min,Math.min(limit.max,q.rotation)),x:b.parent?0:q.x,y:b.parent?0:q.y,scale:1};}};
 const solve=(part:'Arm'|'Leg',side:'L'|'R',target:Vec,contact=false)=>{
  const {lower}=limbChain(rig,part,side);pose=solveChain(rig.bones,pose,lower.id,{x:lower.length,y:0},target,{limit:2,memo:{side:1}});constrain();
  const reached=tipOf(worldMatrices(rig.bones,pose).get(lower.id)!,lower),error=Math.hypot(reached.x-target.x,reached.y-target.y);ikError=Math.max(ikError,error);if(contact)contacts.push({bone:lower.id,target});
 };
 for(const side of ['L','R'] as const){
  const {lower}=limbChain(rig,'Leg',side),ankle=tipOf(rest.get(lower.id)!,lower);let x=ankle.x+travel,y=ankle.y;
  if(o.kind==='walk'||o.kind==='run'){
   const q=(phase+(side==='L'?.5:0))%1;
   if(q<stance)x+=stride*(.5-q/stance);
   else{const u=(q-stance)/(1-stance);x+=stride*(-.5+smooth(u));y-=legLength*(isRun?.23:.1)*s*Math.sin(Math.PI*u);}
   solve('Leg',side,{x,y},q<stance);
  }else if(o.kind==='jump'&&p>=.16&&p<.8){
   const u=(p-.16)/.64,w=Math.sin(Math.PI*u)**2,{upper}=limbChain(rig,'Leg',side);
   const grounded=(extra:number)=>solveChain(rig.bones,{...pose,[root.id]:{...pose[root.id],y:rootBase.y+baseDrop+legLength*extra}},lower.id,{x:lower.length,y:0},ankle,{limit:2,memo:{side:1}});
   const launch=grounded(.15*s),landing=grounded(0);
   for(const[role,b,target]of[[`upperLeg${side}`,upper,25*s],[`lowerLeg${side}`,lower,-80*s]] as const){const a=poseOf(launch,b.id).rotation*180/Math.PI,beta=poseOf(landing,b.id).rotation*180/Math.PI;set(role as CharacterRole,(a*(1-u)+beta*u)*(1-w)+target*w);}
  }else if(o.kind==='kick'&&side==='R'){
   solve('Leg',side,{x:ankle.x+legLength*.7*s*pulse,y:ankle.y-legLength*.5*s*pulse});
  }else solve('Leg',side,{x,y},true);
  // Keep the foot orientation near its original world orientation without scaling.
  const foot=roleBone(rig,`foot${side}` as CharacterRole),world=worldMatrices(rig.bones,pose),old=rest.get(foot.id)!,now=world.get(foot.id)!;
  const delta=Math.atan2(old[1],old[0])-Math.atan2(now[1],now[0]);set(`foot${side}` as CharacterRole,(poseOf(pose,foot.id).rotation+Math.atan2(Math.sin(delta),Math.cos(delta)))*180/Math.PI);
 }
 for(const side of ['L','R'] as const){
  if(o.kind==='jab'||o.kind==='kick'){
   const {upper}=limbChain(rig,'Arm',side),origin=applyPoint(rest.get(upper.id)!,{x:0,y:0}),arm=limbChain(rig,'Arm',side),reach=arm.upper.length+arm.lower.length;
   const extend=o.kind==='jab'&&side==='R'?pulse:0;
   solve('Arm',side,{x:origin.x+reach*(.36+.5*extend*s),y:origin.y+rootY+reach*.15});
  }else{
   const wave=Math.sin(phase*2*Math.PI+(side==='L'?Math.PI:0));offset(`upperArm${side}` as CharacterRole,(isRun?28:17)*s*wave);offset(`lowerArm${side}` as CharacterRole,-(isRun?55:10)*s*(.7+.3*wave));
  }
 }
 if(ikError>Math.max(1,legLength*.035))throw new Error(`The requested pose exceeds connected joint limits or reach (${ikError.toFixed(1)} scene pixels). Reduce movement or review the rig/limits; no distorted take was applied.`);
 return{pose,contacts,ikError};
}
export function assertFightClearance(rig:Layer,pose:Pose){
 const world=worldMatrices(rig.bones,pose),head=roleBone(rig,'head'),hm=world.get(head.id)!,center=applyPoint(hm,{x:head.length*.5,y:0}),radius=head.length*.28;
 for(const part of ['Arm','Leg'] as const)for(const side of ['L','R'] as const){const{upper,lower}=limbChain(rig,part,side);for(const b of [upper,lower]){const m=world.get(b.id)!,start=applyPoint(m,{x:0,y:0}),end=tipOf(m,b);if(segmentDistance(center,start,end).d<radius)throw new Error('Experimental choreography would cross this character’s protected head area. Reduce movement or correct the rig; no take was applied.');}}
}
export async function generateCharacterTake(plan:CharacterMotionPlan,signal:AbortSignal,progress:(done:number,total:number,stage:string)=>void=()=>{}):Promise<CharacterTake>{
 const deadline=performance.now()+60000;
 const check=()=>{if(performance.now()>deadline)throw new Error('Character study exceeded 60 seconds. Use a shorter interval or a smaller rig.');if(signal.aborted)throw new DOMException('Character generation cancelled','AbortError');};check();
 const generated:Keyframe[]=[];const {rig}=plan;
 for(let i=0;i<plan.ticks.length;i++){
  check();const frame=plan.ticks[i],p=characterMotionPose(plan,frame);characterPose(rig.bones,rig.character!,p.pose);
  generated.push({frame,items:[],pose:p.pose,tween:{ease:'linear'},label:`${plan.options.kind} · ${i+1}/${plan.ticks.length}`});progress(i+1,plan.ticks.length,'Generating editable native poses');
  if(i%4===0)await new Promise<void>(r=>setTimeout(r,0));
 }
 generated.at(-1)!.tween=null;
 const copy={...rig,keyframes:plan.options.kind==='bridge'?[...rig.keyframes.filter(k=>k.frame<plan.from||k.frame>plan.to),...generated].sort((a,b)=>a.frame-b.frame):generated,length:plan.length};
 if(plan.options.kind==='bridge')for(const key of copy.keyframes){if(key.frame===plan.to)key.tween=rig.keyframes.find(k=>k.frame===plan.to)!.tween;}
 let maximumContactError=0,maximumStep=0,outsideTicks=0;let previous:Map<string,ReturnType<typeof tipOf>>|undefined;
 for(let frame=plan.from;frame<=plan.to;frame++){
  check();const pose=poseAt(copy,frame);characterPose(rig.bones,rig.character!,pose);
  if(plan.options.kind==='jab'||plan.options.kind==='kick')assertFightClearance(rig,pose);
  const world=worldMatrices(rig.bones,pose),tips=new Map(rig.bones.map(b=>[b.id,tipOf(world.get(b.id)!,b)]));
  if([...tips.values()].some(p=>p.x<0||p.y<0||p.x>plan.width||p.y>plan.height))outsideTicks++;
  if(previous)for(const[id,p]of tips){const q=previous.get(id)!;maximumStep=Math.max(maximumStep,Math.hypot(p.x-q.x,p.y-q.y));}previous=tips;
  for(const c of characterMotionPose(plan,frame).contacts){const tip=tips.get(c.bone)!;maximumContactError=Math.max(maximumContactError,Math.hypot(tip.x-c.target.x,tip.y-c.target.y));}
  if((frame-plan.from)%8===0){progress(frame-plan.from+1,plan.to-plan.from+1,'Auditing every scene tick');await new Promise<void>(r=>setTimeout(r,0));}
 }
 check();
 const layers=plan.layers.map(l=>l.id===rig.id?copy:{...l,length:Math.max(l.length,plan.length)});
 return{plan,layers,report:{samples:generated.length,auditedTicks:plan.to-plan.from+1,maximumContactError,maximumStep,warnings:['Procedural 2D cutout study, not production-quality or semantic anatomy validation.','Rigid artwork retains its original shapes/colors; turns, expressions, fabric dynamics and hidden surfaces are not generated.',...(plan.options.travel?['Travel clips are not seamless position loops; planted-foot targets require visual review.']:['In-place gait is a treadmill study; feet move through the scene rather than planting in world space.']),...(outsideTicks?[`${outsideTicks} ticks have joints outside the scene. Adjust placement/movement and inspect clipping before export.`]:[]),...(maximumContactError>1?[`Coarse sampling drifts up to ${maximumContactError.toFixed(2)} scene pixels from contact targets. Try every-tick sampling.`]:[]),...(plan.options.kind==='jab'||plan.options.kind==='kick'?['Single-character guard/drill only. No opponent, contact dynamics, collision/depth reconstruction or injury simulation. Head clearance and joint limits cannot certify anatomy.']:[])]}};
}
