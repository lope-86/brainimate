// Original MIT-licensed procedural test artwork. No third-party character, model,
// copied image or generated-AI asset. A controlled shaded anime-style test fixture,
// not evidence that arbitrary production anime or changed anatomy can be recovered.
/** @param {number} t @param {'walk'|'run'|'action'} [motion] */
export function animePixels(t, motion='walk') {
 const width=128,height=128,data=new Uint8ClampedArray(width*height*4);
 const wave=Math.sin(2*Math.PI*t),swing=wave*(motion==='walk'?10:motion==='run'?32:65)*Math.PI/180;
 /** @param {number} x @param {number} y @param {number} cx @param {number} cy @param {number} rx @param {number} ry */
 const ellipse=(x,y,cx,cy,rx,ry)=>(x-cx)**2/rx**2+(y-cy)**2/ry**2<1;
 /** @param {number} x @param {number} y @param {number} cx @param {number} cy @param {number} angle @param {number} length @param {number} radius @param {number[]} base @param {number[]} shade */
 function limb(x,y,cx,cy,angle,length,radius,base,shade){
  const dx=x-cx,dy=y-cy,u=Math.cos(angle)*dx+Math.sin(angle)*dy,v=-Math.sin(angle)*dx+Math.cos(angle)*dy;
  const d=u*u+(v-Math.max(0,Math.min(length,v)))**2;
  if(d>radius*radius)return null;
  return d>(radius-1.1)**2?[28,29,46,255]:u>radius*.2?shade:base;
 }
 /** @type {[number,number,number[],number[]][]} */
 const legs=[[57,swing*.7,[58,65,103,255],[39,43,78,255]],[71,-swing*.7,[78,85,120,255],[51,56,88,255]]];
 /** @type {[number,number,number[],number[]][]} */
 const arms=[[49,-.18+swing,[185,91,115,255],[132,57,87,255]],[79,.18-swing,[89,159,146,255],[54,111,107,255]]];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  let c=[250,250,255,255];
  for(const [cx,a,base,shade]of legs){
   c=limb(x,y,cx,84,a,27,4.5,base,shade)??c;
  }
  if(x>=50&&x<=78&&y>=51&&y<=86)c=x===50||x===78||y===86?[27,28,45,255]:x>66?[51,82,146,255]:[79,123,196,255];
  if(x>=62&&x<=65&&y>=54&&y<85)c=[194,213,245,255];
  if(y>=54&&y<=60&&Math.abs(x-64)<(60-y)*1.5)c=[239,224,215,255];
  for(const [cx,a,base,shade]of arms)c=limb(x,y,cx,55,a,25,4.5,base,shade)??c;
  if(ellipse(x,y,64,29,18,20))c=[26,29,48,255];
  if(ellipse(x,y,64,32,14,17))c=x>67?[222,170,155,255]:[248,208,183,255];
  // Hair cap, tapered bangs, separate highlights, large outlined eyes and iris glints.
  if(ellipse(x,y,64,24,18,16)&&(y<22||x<51||x>77||y<32-((x-49)%9)*1.5))c=x>64?[34,41,70,255]:[52,65,103,255];
  if(x>=54&&x<=57&&y>=15&&y<=20)c=[96,117,157,255];
  for(const cx of [58,70]){
   if(ellipse(x,y,cx,33,4.2,5.1))c=[26,28,44,255];
   if(ellipse(x,y,cx,33.5,3.1,3.8))c=[242,244,251,255];
   if(ellipse(x,y,cx+.5,34,1.8,3.1))c=[62,105,140,255];
   if(ellipse(x,y,cx+.8,34.3,.9,2.3))c=[23,37,58,255];
   if(x===cx&&y===32)c=[255,255,255,255];
  }
  if(y===44&&x>=61&&x<=67)c=[128,65,78,255];
  if(x===65&&y>=38&&y<=40)c=[190,129,119,255];
  data.set(c,(y*width+x)*4);
 }
 return {width,height,data};
}
