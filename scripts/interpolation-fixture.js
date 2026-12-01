// Original generated test artwork: no external images, faces, models or additional dependencies.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { zipSync, zlibSync, strToU8 } from 'fflate';
function crc32(bytes) { let crc=0xffffffff;for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^(0xedb88320&-(crc&1));}return(crc^0xffffffff)>>>0; }
function chunk(type,data){const body=Buffer.concat([Buffer.from(type),data]),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(body));return Buffer.concat([len,body,crc]);}
function png(cx,changed=false){
 const width=128,height=128,pixels=Buffer.alloc(height*(width*4+1));
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const at=y*(width*4+1)+1+x*4;let color=[255,255,255,255];
  if((x-cx)**2+(y-64)**2<24**2){const eye=((x-cx+9)**2+(y-57)**2<8)||((x-cx-9)**2+(y-57)**2<8);const mouth=Math.abs(x-cx)<=10&&y>=(changed?64:76)&&y<=(changed?68:79);color=eye||mouth?[20,20,20,255]:[240,180,100,255];}
  pixels.set(color,at);
 }
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(width);ihdr.writeUInt32BE(height,4);ihdr[8]=8;ihdr[9]=6;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlibSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
}
function project(name,sources){
 const assets={},files={},keys=[];
 sources.forEach(([cx,changed],i)=>{const data=png(cx,changed),id='demo-'+createHash('sha256').update(data).digest('hex').slice(0,24);assets[id]={id,type:'image',name:`Demo ${i+1}.png`,data:`assets/${id}.png`};files[`assets/${id}.png`]=[data,{level:0,mtime:new Date('2026-01-01T00:00:00Z')}];keys.push({frame:i*4,items:[{id:`demo-item-${i}`,type:'image',name:`Demo ${i+1}`,asset:id,width:128,height:128,transform:[1,0,0,1,0,0],visible:true,locked:false,opacity:1,blend:'normal',skin:null}],pose:{},tween:null,label:`Source ${i+1}`});});
 const doc={version:1,name,width:128,height:128,fps:24,bg:'#ffffff',layers:[{id:'phase3-demo-layer',name:'Original demo artwork',type:'normal',visible:true,locked:false,outline:false,color:'#5b7fc9',parent:null,imageSequence:{version:1,artworkFps:12},keyframes:keys,length:keys.length*4,bones:[]}],assets,symbols:{},guides:{h:[],v:[]},swatches:[]};
 files['document.json']=[strToU8(JSON.stringify(doc)),{mtime:new Date('2026-01-01T00:00:00Z')}];return zipSync(files);
}
mkdirSync('static/examples',{recursive:true});
writeFileSync('static/examples/interpolation-motion.brainimate',project('Rigid motion demo',[[36,false],[60,false],[84,false]]));
writeFileSync('static/examples/interpolation-expression.brainimate',project('Expression rejection demo',[[48,false],[48,true]]));
console.log('Prepared original Phase 3 motion and expression-stress project fixtures.');
