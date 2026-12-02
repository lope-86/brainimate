// Original MIT: shape-preserving cubic Hermite interpolation (Fritsch–Carlson
// weighted harmonic tangents). No dependency or borrowed implementation.
import type {Keyframe,BonePose} from '$lib/core/types';
import type {Pose} from '$lib/rig/bones';
const rest:BonePose={rotation:0,x:0,y:0,scale:1};
export function monotoneValue(times:number[],values:number[],at:number):number {
 if(times.length!==values.length||!times.length||times.some((t,i)=>!Number.isFinite(t)||(i>0&&t<=times[i-1]))||values.some(v=>!Number.isFinite(v))||!Number.isFinite(at))throw new Error('Cubic keys require finite values and increasing times.');
 if(at<=times[0])return values[0];if(at>=times.at(-1)!)return values.at(-1)!;
 const i=times.findIndex((t,j)=>j>0&&t>at)-1,h=times[i+1]-times[i],d=(values[i+1]-values[i])/h;
 const slope=(j:number)=>{
  if(j===0||j===times.length-1)return 0; // rest at the ends; do not invent momentum outside a take
  const a=times[j]-times[j-1],b=times[j+1]-times[j],u=(values[j]-values[j-1])/a,v=(values[j+1]-values[j])/b;
  if(u*v<=0)return 0;const w1=2*b+a,w2=b+2*a;return(w1+w2)/(w1/u+w2/v);
 };
 const t=(at-times[i])/h,t2=t*t,t3=t2*t;
 const result=(2*t3-3*t2+1)*values[i]+(t3-2*t2+t)*h*slope(i)+(-2*t3+3*t2)*values[i+1]+(t3-t2)*h*slope(i+1);
 // Guard floating point excursions while preserving all exact keyed extrema.
 return Math.max(Math.min(values[i],values[i+1]),Math.min(Math.max(values[i],values[i+1]),result));
}
export function cubicPose(keys:Keyframe[],at:number):Pose {
 const times=keys.map(k=>k.frame),out:Pose={};
 for(const id of new Set(keys.flatMap(k=>Object.keys(k.pose)))){
  const p={} as BonePose;
  for(const channel of ['rotation','x','y','scale'] as const){
   const values=keys.map(k=>(k.pose[id]??rest)[channel]);
   if(channel==='rotation')for(let i=1;i<values.length;i++)values[i]=values[i-1]+Math.atan2(Math.sin(values[i]-values[i-1]),Math.cos(values[i]-values[i-1]));
   p[channel]=monotoneValue(times,values,at);
  }out[id]=p;
 }return out;
}
