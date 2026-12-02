import {it,expect,describe} from 'vitest';
import {makeDoc} from '$lib/editor/editor';
import {generateProTake,DEFAULT_PRO_OPTIONS,secondaryStep,validateProOptions} from './motion';
import {proCharacter} from './character';
import {characterPose,roleBone} from '$lib/rig/character';
import {poseAt} from '$lib/render/frame';
import {poseOf} from '$lib/rig/bones';
const signal=()=>new AbortController().signal;
describe('Pro contact motion and authored choreography',()=>{
 it('generates a six-second two-character action with native editable keys and independent IDs',async()=>{const doc=makeDoc(640,360,24),take=await generateProTake(doc,DEFAULT_PRO_OPTIONS,signal());expect(take.length).toBe(144);expect(take.rigIds).toHaveLength(2);const rigs=take.layers.filter(l=>l.type==='rig');expect(rigs.map(l=>l.keyframes.length)).toEqual([144,144]);expect(new Set(rigs.flatMap(l=>l.bones.map(b=>b.id))).size).toBe(38);expect(take.report.secondaryPeak).toBeGreaterThan(0);expect(take.layers.some(l=>l.name.includes('background'))).toBe(true);console.log('ACTION METRICS',take.report);for(const r of rigs)for(let t=0;t<144;t++)expect(()=>characterPose(r.bones,r.character!,poseAt(r,t))).not.toThrow();},15000);
 it('keeps original artwork/bone lengths fixed and reports stance drift',async()=>{const doc=makeDoc(640,360,24),d=proCharacter(640,360);doc.layers=d.layers;const before=JSON.stringify(doc),take=await generateProTake(doc,{...DEFAULT_PRO_OPTIONS,kind:'walk',duration:3},signal(),undefined,d.rigId);expect(JSON.stringify(doc)).toBe(before);expect(take.layers.find(l=>l.type==='rig')!.bones.map(b=>b.length)).toEqual(d.layers.find(l=>l.type==='rig')!.bones.map(b=>b.length));console.log('WALK METRICS',take.report);expect(take.report.maximumContactError).toBeLessThan(6);});
 it.each(['run','jump'] as const)('generates finite %s motion with original geometry and bounded secondary motion',async kind=>{const doc=makeDoc(640,360,24),d=proCharacter(640,360);doc.layers=d.layers;const take=await generateProTake(doc,{...DEFAULT_PRO_OPTIONS,kind,duration:3},signal(),undefined,d.rigId);expect(take.report.auditedTicks).toBe(72);expect(take.report.secondaryPeak).toBeLessThan(.4);expect(take.layers.find(l=>l.type==='rig')!.keyframes.every(k=>Object.values(k.pose).every(p=>p.scale===1&&[p.rotation,p.x,p.y].every(Number.isFinite)))).toBe(true);console.log(kind,take.report.maximumContactError);});
 it('cancels before and during work without changing the source or returning partial takes',async()=>{const doc=makeDoc(640,360,24),before=JSON.stringify(doc),a=new AbortController();a.abort();await expect(generateProTake(doc,DEFAULT_PRO_OPTIONS,a.signal)).rejects.toMatchObject({name:'AbortError'});const b=new AbortController();await expect(generateProTake(doc,DEFAULT_PRO_OPTIONS,b.signal,done=>{if(done>=5)b.abort();})).rejects.toMatchObject({name:'AbortError'});expect(JSON.stringify(doc)).toBe(before);});
 it('integrates spring dynamics stably with damping and settles to rest',()=>{let s={angle:0,velocity:0};for(let i=0;i<120;i++)s=secondaryStep(s,.15,1/60);expect(s.angle).toBeCloseTo(.15,3);for(let i=0;i<240;i++)s=secondaryStep(s,0,1/60);expect(Math.abs(s.angle)).toBeLessThan(.00001);expect(()=>secondaryStep(s,0,2)).toThrow();});
 it('rejects invalid duration/rate/complexity and missing source rigs',async()=>{const doc=makeDoc(640,360,24);for(const bad of [{duration:11},{duration:4},{amount:NaN},{secondary:2},{sampling:3}])expect(()=>validateProOptions(doc,{...DEFAULT_PRO_OPTIONS,...bad} as any)).toThrow();await expect(generateProTake(doc,{...DEFAULT_PRO_OPTIONS,kind:'walk'},signal())).rejects.toThrow(/Choose/);expect(()=>validateProOptions({...doc,fps:120},DEFAULT_PRO_OPTIONS)).toThrow();});
});

describe('Pro limits and quality invariants',()=>{
 it.each([.3,.7,1])('keeps action contact targets within one scene pixel at %s movement',async amount=>{const take=await generateProTake(makeDoc(640,360,24),{...DEFAULT_PRO_OPTIONS,amount},signal());expect(take.report.maximumContactError).toBeLessThan(1);expect(take.report.maximumJointStep).toBeLessThan(22);});
 it('allows background-free action and turns secondary motion off exactly',async()=>{const take=await generateProTake(makeDoc(640,360,24),{...DEFAULT_PRO_OPTIONS,background:false,secondary:0},signal());expect(take.layers.some(l=>l.name.includes('background'))).toBe(false);expect(take.report.secondaryPeak).toBe(0);});
 it('bridges through original keys with exact endpoints, keeps outside keys and rejects invalid ranges',async()=>{const doc=makeDoc(640,360,24),d=proCharacter(640,360);doc.layers=d.layers;const rig=doc.layers.find(l=>l.id===d.rigId)!,bone=rig.bones[0].id;rig.length=61;for(const l of doc.layers)l.length=61;rig.keyframes=[0,12,24,60].map((frame,i)=>({frame,items:[],pose:{[bone]:{rotation:0,x:i*5,y:0,scale:1}},tween:{ease:'linear'},label:''}));const take=await generateProTake(doc,{...DEFAULT_PRO_OPTIONS,kind:'bridge',from:12,to:24,secondary:0},signal(),undefined,d.rigId),out=take.layers.find(l=>l.type==='rig')!;expect(out.keyframes.map(k=>k.frame)).toEqual([0,...Array.from({length:13},(_,i)=>i+12),60]);expect(Object.values(out.keyframes[1].pose)[0].x).toBe(5);expect(Object.values(out.keyframes[13].pose)[0].x).toBe(10);await expect(generateProTake(doc,{...DEFAULT_PRO_OPTIONS,kind:'bridge',from:1,to:24},signal(),undefined,d.rigId)).rejects.toThrow(/existing/);});
});

it('keeps secondary motion comparable across scene frame rates',async()=>{const a=await generateProTake(makeDoc(640,360,24),DEFAULT_PRO_OPTIONS,signal()),b=await generateProTake(makeDoc(640,360,48),DEFAULT_PRO_OPTIONS,signal());expect(Math.abs(a.report.secondaryPeak-b.report.secondaryPeak)).toBeLessThan(.02);});

it('loads the lead pose before release and delays torso recoil while preserving floor contacts',async()=>{
 const take=await generateProTake(makeDoc(640,360,24),DEFAULT_PRO_OPTIONS,signal());
 const [lead,response]=take.layers.filter(l=>l.type==='rig');
 const at=(rig:typeof lead,role:'hip'|'chest',phase:number)=>poseOf(poseAt(rig,Math.round(phase*(take.length-1))),roleBone(rig,role).id);
 expect(at(lead,'hip',.115).y-at(lead,'hip',0).y).toBeGreaterThan(6);
 expect(at(lead,'hip',.115).y-at(lead,'hip',.265).y).toBeGreaterThan(4);
 expect(at(lead,'chest',.135).rotation).toBeLessThan(-.12);
 expect(at(lead,'chest',.265).rotation).toBeGreaterThan(.12);
 expect(Math.abs(at(response,'chest',.19).rotation)).toBeLessThan(.01);
 expect(Math.abs(at(response,'chest',.3).rotation)).toBeGreaterThan(.10);
 expect(at(lead,'chest',1).rotation).toBeCloseTo(at(lead,'chest',0).rotation);
 expect(take.report.maximumContactError).toBeLessThan(1);
});
