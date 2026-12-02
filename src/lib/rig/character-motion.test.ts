import {describe,it,expect} from 'vitest';
import {makeDoc} from '$lib/editor/editor';
import {characterDemo} from './character-demo';
import {characterLayers,characterPose,roleBone} from './character';
import {assertFightClearance,characterMotionPose,generateCharacterTake,planCharacterMotion,type CharacterMotionKind,type CharacterMotionOptions} from './character-motion';
import {poseAt} from '$lib/render/frame';
import {solveChain} from './ik';
import {poseOf,worldMatrices} from './bones';
const options:CharacterMotionOptions={kind:'walk',duration:2,cycles:2,strength:.6,travel:false,step:2,from:0,to:24,ease:'inout'};
function setup(){const doc=makeDoc(640,360,24),demo=characterDemo(640,360);doc.layers=demo.layers;return{doc,id:demo.rigId,rig:doc.layers.find(l=>l.id===demo.rigId)!};}
describe('bounded native character motion studies',()=>{
 for(const kind of ['walk','run','jump','jab','kick'] as CharacterMotionKind[])it(`generates and audits ${kind} without limb scaling, child detachment or artwork changes`,async()=>{
  const{doc,id,rig}=setup(),before=structuredClone(doc),plan=planCharacterMotion(doc,id,{...options,kind,cycles:kind==='walk'||kind==='run'?2:1});const take=await generateCharacterTake(plan,new AbortController().signal);
  expect(doc).toEqual(before);expect(take.report.auditedTicks).toBe(48);expect(take.report.samples).toBe(25);expect(take.layers[0].keyframes).toEqual(characterLayers(doc,id)[0].keyframes);
  const output=take.layers.find(l=>l.id===id)!;for(let frame=0;frame<48;frame++){const pose=poseAt(output,frame);expect(()=>characterPose(rig.bones,rig.character!,pose)).not.toThrow();const world=worldMatrices(rig.bones,pose);for(const b of rig.bones)expect(Math.hypot(world.get(b.id)![0],world.get(b.id)![1])*b.length).toBeCloseTo(b.length,7);}
  expect(take.report.maximumStep).toBeLessThan(40);expect(take.report.maximumContactError).toBeLessThan(4);
 });
 it('targets stationary world-space stance feet during travel and reports coarse tween drift',()=>{
  const{doc,id}=setup(),plan=planCharacterMotion(doc,id,{...options,travel:true,step:1}),a=characterMotionPose(plan,1),b=characterMotionPose(plan,2),contact=a.contacts.find(c=>b.contacts.some(d=>d.bone===c.bone))!,next=b.contacts.find(c=>c.bone===contact.bone)!;
  expect(next.target.x).toBeCloseTo(contact.target.x,6);expect(next.target.y).toBeCloseTo(contact.target.y,6);expect(a.ikError).toBeLessThan(.1);
 });
 it('bridges existing pose keys with exact endpoint poses and native constrained in-betweens',async()=>{
  const{doc,id,rig}=setup(),head=roleBone(rig,'head');rig.length=25;rig.keyframes=[{frame:0,items:[],pose:{[head.id]:{rotation:-.2,x:0,y:0,scale:1}},tween:null,label:'A'},{frame:24,items:[],pose:{[head.id]:{rotation:.2,x:0,y:0,scale:1}},tween:null,label:'B'}];const take=await generateCharacterTake(planCharacterMotion(doc,id,{...options,kind:'bridge'}),new AbortController().signal),out=take.layers.find(l=>l.id===id)!;
  expect(out.keyframes[0].pose).toEqual(rig.keyframes[0].pose);expect(out.keyframes.at(-1)!.pose).toEqual(rig.keyframes[1].pose);expect(poseOf(poseAt(out,12),head.id).rotation).toBeCloseTo(0);expect(out.length).toBe(25);
 });
 it('can replace a short interval in a dense 600-key rig without dropping unrelated keys',async()=>{
  const{doc,id,rig}=setup();rig.length=600;rig.keyframes=Array.from({length:600},(_,frame)=>({frame,items:[],pose:{},tween:null,label:'Original '+frame}));doc.layers.find(l=>l.type==='normal')!.length=600;
  const untouched=structuredClone(rig.keyframes.filter(k=>k.frame>12)),take=await generateCharacterTake(planCharacterMotion(doc,id,{...options,kind:'bridge',from:0,to:12}),new AbortController().signal),out=take.layers.find(l=>l.id===id)!;
  expect(out.keyframes.filter(k=>k.frame>12)).toEqual(untouched);expect(out.keyframes.length).toBe(594);expect(out.length).toBe(600);
 });
 it('keeps a custom reference face orientation and original rigid geometry through a gait',async()=>{
  const{doc,id,rig}=setup(),head=roleBone(rig,'head'),body=roleBone(rig,'body');rig.keyframes[0].pose={[head.id]:{rotation:.2,x:0,y:0,scale:1},[body.id]:{rotation:.05,x:0,y:0,scale:1}};
  const reference=worldMatrices(rig.bones,rig.keyframes[0].pose).get(head.id)!,take=await generateCharacterTake(planCharacterMotion(doc,id,options),new AbortController().signal),out=take.layers.find(l=>l.id===id)!;
  for(let f=0;f<48;f++){const m=worldMatrices(rig.bones,poseAt(out,f)).get(head.id)!;for(let c=0;c<4;c++)expect(m[c]).toBeCloseTo(reference[c],8);}
 });
 it('rejects a limb crossing the protected head zone in experimental choreography',()=>{
  const{rig}=setup(),upper=roleBone(rig,'upperArmR'),lower=roleBone(rig,'lowerArmR'),head=roleBone(rig,'head'),hm=worldMatrices(rig.bones,{}).get(head.id)!,center={x:hm[4]+hm[0]*head.length*.5,y:hm[5]+hm[1]*head.length*.5};
  const pose=solveChain(rig.bones,{},lower.id,{x:lower.length,y:0},center,{limit:2});expect(()=>assertFightClearance(rig,pose)).toThrow(/protected head/);
 });
 it('cancels after progress without partial project edits or late completion',async()=>{
  const{doc,id}=setup(),before=structuredClone(doc),controller=new AbortController();const work=generateCharacterTake(planCharacterMotion(doc,id,options),controller.signal,()=>controller.abort());await expect(work).rejects.toMatchObject({name:'AbortError'});expect(doc).toEqual(before);
 });
 it('rejects excessive memory/time/key budgets, invalid settings, disconnected chains and narrow unsafe limits',async()=>{
  const{doc,id,rig}=setup();for(const change of [{duration:20},{duration:NaN,cycles:8},{strength:NaN},{step:3},{kind:'jump',duration:1,cycles:2}])expect(()=>planCharacterMotion(doc,id,{...options,...change} as CharacterMotionOptions)).toThrow();
  doc.fps=120;expect(()=>planCharacterMotion(doc,id,options)).toThrow(/1–60/);doc.fps=24;
  const lower=roleBone(rig,'lowerLegR');lower.y=4;expect(()=>planCharacterMotion(doc,id,options)).toThrow(/connected/);lower.y=0;rig.character!.limits[lower.id]={min:0,max:0};await expect(generateCharacterTake(planCharacterMotion(doc,id,options),new AbortController().signal)).rejects.toThrow(/reach/);
 });
});
