import type {CharacterRole,Vec} from '$lib/core/types';
import {defaultLandmarks,type Landmarks} from '$lib/pro/character';
import type {Bounds} from './mask';
export const PART_ROLES=['head','neck','torso','hips','upperArmL','lowerArmL','handL','upperArmR','lowerArmR','handR','upperLegL','lowerLegL','footL','upperLegR','lowerLegR','footR','hair','eyeL','eyeR','eyebrowL','eyebrowR','mouth','finger','clothing','armor','scarf','weapon','accessory','wing','tail','custom'] as const;
export interface PartRegion {id:string;name:string;role:string;polygon:Vec[];pivot:Vec;bone:CharacterRole;reviewed:boolean;replacement?:string}
const rect=(x:number,y:number,w:number,h:number):Vec[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
function capsule(a:Vec,b:Vec,r:number):Vec[]{const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l;return[{x:a.x-r*ux-r*uy,y:a.y-r*uy+r*ux},{x:a.x-r*ux+r*uy,y:a.y-r*uy-r*ux},{x:b.x+r*ux+r*uy,y:b.y+r*uy-r*ux},{x:b.x+r*ux-r*uy,y:b.y+r*uy+r*ux}];}
export function suggestedLandmarks(bounds:Bounds):Landmarks{const marks=defaultLandmarks(bounds.width,bounds.height);return Object.fromEntries(Object.entries(marks).map(([id,p])=>[id,{x:p.x+bounds.x,y:p.y+bounds.y}])) as Landmarks;}
export function suggestParts(m:Landmarks,bounds:Bounds):PartRegion[]{
 const r=bounds.height*.038,out:PartRegion[]=[];const add=(role:string,polygon:Vec[],pivot:Vec,bone:CharacterRole)=>out.push({id:'part-'+role,name:role,role,polygon,pivot:{...pivot},bone,reviewed:false});
 add('head',rect(m.neck.x-bounds.width*.27,bounds.y,bounds.width*.54,Math.max(1,m.neck.y-bounds.y+r)),m.neck,'head');add('neck',capsule(m.neck,m.chest,r*.7),m.neck,'neck');
 add('torso',[{x:m.shoulderL.x-r,y:m.shoulderL.y-r},{x:m.shoulderR.x+r,y:m.shoulderR.y-r},{x:m.hipR.x+r,y:m.hipR.y+r},{x:m.hipL.x-r,y:m.hipL.y+r}],m.hip,'chest');
 add('hips',rect(m.hipL.x-r,m.hip.y-r,m.hipR.x-m.hipL.x+2*r,2.5*r),m.hip,'hip');
 for(const s of ['L','R'] as const){add('upperArm'+s,capsule(m[`shoulder${s}`],m[`elbow${s}`],r),m[`shoulder${s}`],`upperArm${s}`);add('lowerArm'+s,capsule(m[`elbow${s}`],m[`wrist${s}`],r*.85),m[`elbow${s}`],`lowerArm${s}`);add('hand'+s,rect(m[`wrist${s}`].x-r,m[`wrist${s}`].y-r,2*r,3*r),m[`wrist${s}`],`hand${s}`);add('upperLeg'+s,capsule(m[`hip${s}`],m[`knee${s}`],r*1.35),m[`hip${s}`],`upperLeg${s}`);add('lowerLeg'+s,capsule(m[`knee${s}`],m[`ankle${s}`],r),m[`knee${s}`],`lowerLeg${s}`);add('foot'+s,rect(m[`ankle${s}`].x-r,m[`ankle${s}`].y-r,3*r,2.5*r),m[`ankle${s}`],`foot${s}`);}
 return out;
}
export function validatePart(p:PartRegion,width:number,height:number){if(!p||typeof p.id!=='string'||!p.id||typeof p.name!=='string'||!p.name.trim()||p.name.length>120||!Array.isArray(p.polygon)||p.polygon.length<3||p.polygon.length>256||![p.pivot,...p.polygon].every(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=-width*.2&&v.x<=width*1.2&&v.y>=-height*.2&&v.y<=height*1.2))throw Error('Use a named region with 3–256 finite points close to the image bounds.');const area=Math.abs(p.polygon.reduce((n,v,i)=>{const q=p.polygon[(i+1)%p.polygon.length];return n+v.x*q.y-q.x*v.y;},0))/2;if(area<1)throw Error('The part polygon has no usable area.');}
