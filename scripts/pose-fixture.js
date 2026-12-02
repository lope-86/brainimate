// Original, non-AI synthetic character poses and independent midpoint truth.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { zipSync, zlibSync, strToU8 } from 'fflate';
function crc32(bytes){let crc=0xffffffff;for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^(0xedb88320&-(crc&1));}return(crc^0xffffffff)>>>0;}
function chunk(type,data){const body=Buffer.concat([Buffer.from(type),data]),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(body));return Buffer.concat([len,body,crc]);}
function segment(x,y,ax,ay,bx,by){const u=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2)));return (x-ax-u*(bx-ax))**2+(y-ay-u*(by-ay))**2;}
function png(t){
 const side=96,rows=Buffer.alloc(side*(side*4+1));
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  let c=[255,255,255,255];
  const left=(45-35*t)*Math.PI/180,right=(30+30*t)*Math.PI/180;
  if(segment(x,y,40,42,40-28*Math.cos(left),42+28*Math.sin(left))<16)c=[220,60,50,255];
  if(segment(x,y,56,42,56+28*Math.cos(right),42+28*Math.sin(right))<16)c=[30,170,80,255];
  if(x>=40&&x<=56&&y>=38&&y<=68)c=[30,100,220,255];
  if((x>=40&&x<=45||x>=51&&x<=56)&&y>=69&&y<=85)c=[35,35,55,255];
  if((x-48)**2+(y-22)**2<12**2)c=((x===44||x===52)&&y>=19&&y<=21)||(y===27&&x>=44&&x<=52)?[20,20,20,255]:[240,180,100,255];
  rows.set(c,y*(side*4+1)+1+x*4);
 }
 const header=Buffer.alloc(13);header.writeUInt32BE(side);header.writeUInt32BE(side,4);header[8]=8;header[9]=6;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlibSync(rows)),chunk('IEND',Buffer.alloc(0))]);
}
const root='static/examples',assets={},files={},keyframes=[],mtime=new Date('2026-01-01T00:00:00Z');
mkdirSync(`${root}/pose`,{recursive:true});
for(const [n,t]of [['a',0],['mid',.5],['b',1]]){
 const data=png(t);writeFileSync(`${root}/pose/${n}.png`,data);
 if(n==='mid')continue;
 const id='pose-'+createHash('sha256').update(data).digest('hex').slice(0,24),path=`assets/${id}.png`;
 assets[id]={id,type:'image',name:`Pose ${n}.png`,data:path};files[path]=[data,{level:0,mtime}];
 keyframes.push({frame:keyframes.length*4,items:[{id:`pose-item-${n}`,type:'image',name:`Pose ${n}`,asset:id,width:96,height:96,transform:[1,0,0,1,0,0],visible:true,locked:false,opacity:1,blend:'normal',skin:null}],pose:{},tween:null,label:`Pose ${n.toUpperCase()}`});
}
const doc={version:1,name:'Limb motion demo',width:96,height:96,fps:24,bg:'#ffffff',layers:[{id:'phase3b-pose-layer',name:'Original pose artwork',type:'normal',visible:true,locked:false,outline:false,color:'#5b7fc9',parent:null,imageSequence:{version:1,artworkFps:12},keyframes,length:8,bones:[]}],assets,symbols:{},guides:{h:[],v:[]},swatches:[]};
files['document.json']=[strToU8(JSON.stringify(doc)),{mtime}];writeFileSync(`${root}/interpolation-pose.brainimate`,zipSync(files));
console.log('Prepared original Phase 3B joined-arm pose demo and independent midpoint truth.');
