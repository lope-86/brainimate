// Original MIT vector cutout study. Uses the existing bone/skin/path engine.
import type {Bone,Item,Layer,PathData} from '$lib/core/types';
import {makeGroupItem,makePathItem} from '$lib/core/items';
import {makeAnchor} from '$lib/core/path';
import {ellipsePath,linePath,rectPath} from '$lib/core/shapes';
import {defaultStyle,solid} from '$lib/core/style';
import {newId} from '$lib/core/ids';
import {addBone,worldMatrices} from './bones';
import {inferredDefinition} from './character';
function layer(name:string,type:Layer['type']='normal'):Layer{return{id:newId(),name,type,visible:true,locked:false,outline:false,color:'#8d91db',parent:null,keyframes:[{frame:0,items:[],pose:{},tween:null,label:''}],length:1,bones:[]};}
export function characterDemo(width:number,height:number):{layers:Layer[];rigId:string}{
 const rig=layer('Aki · character rig','rig'),art=layer('Aki · original vector cutouts'),bones:Bone[]=rig.bones,byName=new Map<string,Bone>();
 const scale=Math.min(width/640,height/360),ox=width/2-220*scale,oy=height*.88-307*scale;
 const point=(x:number,y:number)=>({x:ox+x*scale,y:oy+y*scale});
 const add=(name:string,parent:string|null,x:number,y:number,tx:number,ty:number)=>{const b=addBone(bones,parent?byName.get(parent)!.id:null,point(x,y),point(tx,ty),{},{name,color:'#8d91db',reach:.4});byName.set(name,b);return b;};
 add('Hip',null,220,205,220,190);add('Spine','Hip',220,190,220,145);add('Chest','Spine',220,145,220,128);add('Neck','Chest',220,128,220,112);add('Head','Neck',220,112,220,55);
 for(const[s,x,k]of[['L',213,-1],['R',227,1]] as const){
  add(`Upper leg ${s}`,'Hip',x,205,x,253);add(`Lower leg ${s}`,`Upper leg ${s}`,x,253,x,302);add(`Foot ${s}`,`Lower leg ${s}`,x,302,x+19,307);
  add(`Upper arm ${s}`,'Chest',220+k*9,136,220+k*14,178);add(`Lower arm ${s}`,`Upper arm ${s}`,220+k*14,178,236+k*7,211);add(`Hand ${s}`,`Lower arm ${s}`,236+k*7,211,240+k*7,220);
 }
 rig.character=inferredDefinition(rig,[art.id]);
 const path=(name:string,p:PathData,color:string,stroke='#20243c',line=1.4)=>makePathItem(name,p,defaultStyle(solid(color),stroke?solid(stroke):null,line*scale));
 const poly=(name:string,points:number[][],color:string)=>path(name,{closed:true,anchors:points.map(([x,y])=>{const p=point(x,y);return makeAnchor(p.x,p.y);})},color);
 const oval=(name:string,x:number,y:number,rx:number,ry:number,color:string,stroke='#20243c')=>{const p=point(x,y);return path(name,ellipsePath(p.x,p.y,rx*scale,ry*scale),color,stroke);};
 const rectangle=(name:string,x:number,y:number,w:number,h:number,color:string,r=0)=>{const p=point(x,y);return path(name,rectPath(p.x,p.y,w*scale,h*scale,r*scale),color);};
 const bound=(name:string,bone:string,children:Item[])=>{const g=makeGroupItem(name,children);g.skin={rigid:byName.get(bone)!.id,weights:[]};art.keyframes[0].items.push(g);};
 const worlds=worldMatrices(bones,{});
 const segment=(s:'L'|'R',part:'arm'|'leg',upper:boolean,color:string)=>{
  const bone=byName.get(`${upper?'Upper':'Lower'} ${part} ${s}`)!,m=worlds.get(bone.id)!,length=bone.length,r=(part==='leg'?6.5:5)*scale;
  const body=makePathItem(`${part} ${s} ${upper?'upper':'lower'} cloth`,rectPath(-r,-r,length+2*r,2*r,r),defaultStyle(solid(color),solid('#20243c'),1.5*scale),m);
  const shade=makePathItem('Clothing seam',linePath(0,r*.4,length,r*.4),defaultStyle(null,solid(part==='leg'?'#363d63':'#a2b8ed'),scale),m);
  bound(`${part} ${s} · ${upper?'upper':'lower'}`,bone.name,[body,shade]);
 };
 // Stable painter ordering is explicit; poses do not invent unseen surfaces.
 for(const s of ['L','R'] as const){segment(s,'leg',true,s==='L'?'#4e577d':'#68749b');segment(s,'leg',false,s==='L'?'#424b71':'#5b678e');const x=s==='L'?213:227;bound(`Shoe ${s}`,`Foot ${s}`,[rectangle('Shoe',x-4,298,27,11,s==='L'?'#282d48':'#394262',4),rectangle('Sole',x-4,306,27,3,'#bdc6df',1)]);}
 segment('L','arm',true,'#4c69a7');segment('L','arm',false,'#5475b5');bound('Hand L','Hand L',[oval('Hand',229,216,5,8,'#edbba2')]);
 bound('Jacket and torso','Spine',[poly('Jacket',[[207,137],[231,137],[237,191],[229,209],[208,209],[202,191]],'#7393cb'),poly('Jacket shadow',[[225,139],[231,137],[237,191],[229,209],[224,208]],'#48689f'),rectangle('Fastener',218,143,3,59,'#d7dff1',1),poly('Collar',[[207,137],[220,151],[231,137],[225,129],[215,129]],'#e7e2da')]);
 bound('Neck','Neck',[rectangle('Neck',214,109,14,28,'#edbba2',4)]);
 const face:Item[]=[oval('Hair silhouette',224,82,29,36,'#262d49'),oval('Original face',228,86,23,29,'#f6ceb4'),poly('Face shade',[[241,65],[250,83],[247,101],[234,114],[236,89]],'#dfa690'),poly('Hair fringe',[[196,73],[201,53],[225,43],[247,53],[253,72],[246,88],[240,65],[234,84],[226,66],[216,82],[213,65],[203,91]],'#354360'),poly('Hair highlight',[[206,59],[222,49],[231,54],[215,56],[208,72]],'#637b9d'),oval('Far eye',220,87,3.4,5,'#fbfbff'),oval('Near eye',238,87,4.5,6,'#fbfbff'),oval('Far iris',221,88,1.7,3.6,'#527b9a'),oval('Near iris',239,88,2.4,4.5,'#527b9a'),oval('Near pupil',240,88,1,3.5,'#19253a'),oval('Eye glint',239,85,1,1.5,'#ffffff',''),poly('Nose',[[241,94],[245,97],[240,98]],'#dda18e')];
 const a=point(229,104),b=point(237,104);face.push(path('Mouth',linePath(a.x,a.y,b.x,b.y),'#8d5161','#8d5161',1));bound('Face and hair · rigid original','Head',face);
 segment('R','arm',true,'#6488c2');segment('R','arm',false,'#7b9bd0');bound('Hand R','Hand R',[oval('Hand',243,216,5,8,'#f6ceb4')]);
 const folder=layer('Aki · editable character','folder');art.parent=rig.parent=folder.id;
 return{layers:[folder,art,rig],rigId:rig.id};
}
