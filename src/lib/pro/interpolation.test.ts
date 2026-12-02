import {it,expect,describe} from 'vitest';
import {monotoneValue,cubicPose} from './interpolation';
import {makeLayer} from '$lib/editor/editor';
import {poseAt} from '$lib/render/frame';
const key=(frame:number,r:number)=>({frame,items:[],pose:{joint:{rotation:r,x:frame,y:0,scale:1}},tween:{ease:'linear',interpolation:'monotone' as const},label:''});
describe('opt-in Pro interpolation',()=>{
 it('keeps exact unequal-time keys and clamps outside the take',()=>{for(const t of [0,4,17])expect(monotoneValue([0,4,17],[2,8,3],t)).toBe([2,8,3][[0,4,17].indexOf(t)]);expect(monotoneValue([0,4],[2,8],-1)).toBe(2);expect(monotoneValue([0,4],[2,8],8)).toBe(8);});
 it('never overshoots keyed extrema or holds',()=>{for(let t=0;t<=30;t+=.1){const v=monotoneValue([0,10,20,30],[0,1,1,-1],t);expect(v).toBeLessThanOrEqual(1);expect(v).toBeGreaterThanOrEqual(t<10?0:t<20?1:-1);}});
 it('has continuous velocity through unequal-time monotone segments and rests at extrema',()=>{const f=(t:number)=>monotoneValue([0,4,17,22],[0,2,4,1],t),e=.0001;expect((f(4)-f(4-e))/e).toBeCloseTo((f(4+e)-f(4))/e,3);expect(Math.abs((f(17+e)-f(17-e))/(2*e))).toBeLessThan(.001);});
 it('unwraps angles along the short arc without scale or translation overshoot',()=>{const p=cubicPose([key(0,Math.PI*.95),key(10,-Math.PI*.95)],5).joint;expect(p.rotation).toBeCloseTo(Math.PI);expect(p.scale).toBe(1);expect(p.x).toBeCloseTo(5);});
 it('leaves legacy linear/eased poses unchanged and isolates interpolation runs at holds',()=>{const l=makeLayer('rig','#fff','rig');l.keyframes=[key(0,0),key(10,1),key(20,-1)];expect(poseAt(l,5).joint.rotation).toBeCloseTo(.5);l.keyframes[0].tween={ease:'linear'};expect(poseAt(l,5).joint.rotation).toBe(.5);l.keyframes[0].tween=null;expect(poseAt(l,5).joint.rotation).toBe(0);});
 it('rejects non-finite, duplicate, descending and mismatched key data',()=>{for(const[t,v]of[[[0,0],[1,2]],[[2,1],[0,1]],[[0,1],[NaN,2]],[[0,1],[1]]])expect(()=>monotoneValue(t,v,.5)).toThrow();});
});
