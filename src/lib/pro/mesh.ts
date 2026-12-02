// Bounded texture-grid skinning. UVs reference the unmodified source image.
import type {ImageItem,Mat,Vec} from '$lib/core/types';
import {applyPoint,invert,multiply} from '$lib/core/mat';
import type {Rig} from '$lib/rig/bones';
export const MAX_MESH_VERTICES=425;
export function gridPoints(item:ImageItem):Vec[]{
 const g=item.mesh;if(!g||!Number.isInteger(g.columns)||!Number.isInteger(g.rows)||g.columns<1||g.rows<1||g.columns>24||g.rows>24||(g.columns+1)*(g.rows+1)>MAX_MESH_VERTICES||!Number.isFinite(item.width)||!Number.isFinite(item.height)||item.width<=0||item.height<=0)throw new Error('Use a valid image mesh of at most 425 vertices.');
 return Array.from({length:(g.columns+1)*(g.rows+1)},(_,i)=>({x:(i%(g.columns+1))/g.columns*item.width,y:Math.floor(i/(g.columns+1))/g.rows*item.height}));
}
export function deformImage(item:ImageItem,parent:Mat,rig:Rig):ImageItem{
 const points=gridPoints(item),skin=item.skin;if(!skin||skin.rigid||skin.weights.length!==points.length)throw new Error('Image mesh weights must match every grid vertex.');
 const world=multiply(parent,item.transform),inv=invert(world);
 const vertices=points.map((p,i)=>{
  let x=0,y=0,total=0;
  for(const w of skin.weights[i]){const m=rig.skin.get(w.bone);if(!m||!Number.isFinite(w.w)||w.w<0)throw new Error('Invalid image mesh binding.');const q=applyPoint(m,applyPoint(world,p));x+=q.x*w.w;y+=q.y*w.w;total+=w.w;}
  if(Math.abs(total-1)>1e-5)throw new Error('Image mesh weights must sum to one.');return applyPoint(inv,{x,y});
 });
 const cols=item.mesh!.columns,rows=item.mesh!.rows;
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const a=y*(cols+1)+x,b=a+1,c=a+cols+1,d=c+1;
  for(const [i,j,k]of [[a,b,c],[b,d,c]])if(!triangleMatrix(points[i],points[j],points[k],vertices[i],vertices[j],vertices[k]))throw new Error('This image mesh folds or collapses. Reduce movement or correct landmarks; the source image is retained.');
 }
 return{...item,mesh:{...item.mesh!,vertices}};
}
// Rest triangle -> deformed triangle. Reject folded/degenerate triangles instead
// of mirroring facial/body texture. Source aspect/UV data never changes.
export function triangleMatrix(a:Vec,b:Vec,c:Vec,p:Vec,q:Vec,r:Vec):Mat|null{
 const det=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),area=(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
 if(![a,b,c,p,q,r].every(v=>Number.isFinite(v.x)&&Number.isFinite(v.y))||Math.abs(det)<1e-8||area/det<.08)return null;
 return multiply([q.x-p.x,q.y-p.y,r.x-p.x,r.y-p.y,p.x,p.y],invert([b.x-a.x,b.y-a.y,c.x-a.x,c.y-a.y,a.x,a.y]));
}
