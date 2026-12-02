// Original MIT layered courtyard. No downloaded textures or licensed character art.
import type {Item,PathData} from '$lib/core/types';
import {makePathItem} from '$lib/core/items';
import {makeAnchor} from '$lib/core/path';
import {ellipsePath,rectPath,linePath} from '$lib/core/shapes';
import {defaultStyle,solid} from '$lib/core/style';
import {proLayer} from './character';
export function proBackground(w:number,h:number,length:number){
 const layer=proLayer('Pro · moonlit courtyard background'),items:Item[]=layer.keyframes[0].items,k=w/640,l=h/360;
 const path=(name:string,p:PathData,fill:string,stroke:string|null=null)=>{const it=makePathItem(name,p,defaultStyle(solid(fill),stroke?solid(stroke):null,.8));it.transform=[k,0,0,l,0,0];items.push(it);return it;};
 const rect=(name:string,x:number,y:number,width:number,height:number,color:string)=>path(name,rectPath(x,y,width,height),color);
 const poly=(name:string,points:number[][],color:string)=>path(name,{closed:true,anchors:points.map(([x,y])=>makeAnchor(x,y))},color);
 const sky=path('Dusk gradient',rectPath(0,0,640,360),'#10172b');sky.style.fill={type:'linear',x1:0,y1:0,x2:0,y2:360,stops:[{t:0,color:'#0c1428',alpha:1},{t:.65,color:'#29374f',alpha:1},{t:1,color:'#6c6475',alpha:1}]};
 path('Moon halo',ellipsePath(465,65,58,58),'#39465e');path('Moon',ellipsePath(465,65,29,29),'#eee4c6');path('Moon shade',ellipsePath(476,59,25,28),'#d4d1c2');
 for(let i=0;i<22;i++)path('Star',ellipsePath((i*149+18)%640,20+(i*31)%112,.65,.65),'#bbd2df');
 for(let i=0;i<15;i++){const x=i*47-20,height=35+(i*23)%67;rect('Distant roof',x,217-height,40,height,'#273449');for(let j=0;j<3;j++)rect('Distant window',x+5+j*11,226-height,4,6,'#766f65');}
 rect('Garden wall',0,232,640,58,'#334051');rect('Wall coping',0,230,640,5,'#657080');
 for(let x=0;x<640;x+=64)rect('Wall joint',x,238,1,48,'#465464');
 for(const x of [58,543]){rect('Gate post',x,146,12,144,'#282c39');rect('Post moon edge',x,146,2,144,'#88909b');rect('Lantern frame',x-5,185,22,34,'#503e3f');rect('Lantern warm paper',x-2,188,16,26,'#d4a46c');rect('Lantern band',x-4,201,21,3,'#513e40');poly('Gate eaves',[[x-26,147],[x+7,130],[x+38,147],[x+27,151],[x-17,151]],'#202638');}
 poly('Temple roof',[[90,208],[147,183],[207,208],[197,214],[100,214]],'#273143');rect('Temple facade',111,214,77,41,'#4f5058');for(let i=0;i<6;i++)rect('Temple slat',116+i*12,215,3,38,'#282e3d');
 rect('Courtyard ground',0,289,640,71,'#343c4c');for(let y=300;y<360;y+=15){const p=path('Stone seam',linePath(0,y,640,y),'#343c4c','#566071');p.style.fill=null;}
 for(let j=0;j<4;j++)for(let i=0;i<7;i++)rect('Stone cross seam',i*107+(j%2?45:0),292+j*15,1,15,'#4b5669');
 for(const x of [5,615]){poly('Tree trunk',[[x,290],[x+7,112],[x+14,110],[x+18,290]],'#1b2636');for(let i=0;i<10;i++)path('Pine canopy',ellipsePath(x+Math.sin(i)*22,93+i*14,23,12),'#1b2a3c');}
 // Drawn ground shadows are scenery, not actor physics.
 path('Aki ground shadow',ellipsePath(265,338,40,4),'#252c39');path('Ren ground shadow',ellipsePath(378,338,40,4),'#252c39');layer.length=length;return[layer];
}
export function impactLayer(w:number,h:number,length:number){
 const layer=proLayer('Pro · editable impact accents'),items:Item[]=[];
 for(let i=0;i<7;i++){const a=i*Math.PI*2/7,it=makePathItem('Impact spark',linePath(0,0,Math.cos(a)*13,Math.sin(a)*13),defaultStyle(null,solid('#ffe4aa'),2));it.transform=[w/640,0,0,h/360,w*.58,h*.58];items.push(it);}
 const at=Math.round((length-1)*.26);layer.keyframes=[{frame:0,items:[],pose:{},tween:null,label:''},{frame:at,items,pose:{},tween:null,label:'Authored impact accent'},{frame:Math.min(length-1,at+2),items:[],pose:{},tween:null,label:''}];layer.length=length;return layer;
}
