// Original deterministic Phase 3C fixtures and independently rendered truth.
import {mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {zipSync,zlibSync,strToU8} from 'fflate';
import {animePixels} from './lib/anime-art.js';
function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^(0xedb88320&-(c&1));}return(c^0xffffffff)>>>0;}
function chunk(type,data){const body=Buffer.concat([Buffer.from(type),data]),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(body));return Buffer.concat([len,body,crc]);}
function png(f){const rows=Buffer.alloc(f.height*(f.width*4+1));for(let y=0;y<f.height;y++)rows.set(f.data.subarray(y*f.width*4,(y+1)*f.width*4),y*(f.width*4+1)+1);const header=Buffer.alloc(13);header.writeUInt32BE(f.width);header.writeUInt32BE(f.height,4);header[8]=8;header[9]=6;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlibSync(rows)),chunk('IEND',Buffer.alloc(0))]);}
const root='static/examples/anime',mtime=new Date('2026-01-01T00:00:00Z');mkdirSync(root,{recursive:true});
for(const motion of ['walk','run','action']){
 const assets={},files={},keyframes=[];
 for(let i=0;i<5;i++){
  const data=png(animePixels(i/4,motion)),id='anime-'+createHash('sha256').update(data).digest('hex').slice(0,24),path=`assets/${id}.png`;assets[id]={id,type:'image',name:`${motion} ${i+1}.png`,data:path};files[path]=[data,{level:0,mtime}];writeFileSync(`${root}/${motion}-${i}.png`,data);
  keyframes.push({frame:i*18,items:[{id:`anime-item-${motion}-${i}`,type:'image',name:`${motion} ${i+1}`,asset:id,width:128,height:128,transform:[1,0,0,1,0,0],visible:true,locked:false,opacity:1,blend:'normal',skin:null}],pose:{},tween:null,label:`${motion} ${i+1}`});
 }
 for(let i=0;i<4;i++)writeFileSync(`${root}/${motion}-mid-${i}.png`,png(animePixels((i+.5)/4,motion)));
 const doc={version:1,name:`Anime ${motion} study`,width:128,height:128,fps:24,bg:'#fafaff',layers:[{id:`phase3c-${motion}-layer`,name:`Original shaded ${motion} artwork`,type:'normal',visible:true,locked:false,outline:false,color:'#5b7fc9',parent:null,imageSequence:{version:1,artworkFps:12},keyframes,length:74,bones:[]}],assets,symbols:{},guides:{h:[],v:[]},swatches:[]};files['document.json']=[strToU8(JSON.stringify(doc)),{mtime}];writeFileSync(`static/examples/interpolation-anime-${motion}.brainimate`,zipSync(files));
}
writeFileSync(`${root}/README.txt`,'Original procedural shaded anime-style fixtures, code and PNGs: repository MIT license. No third-party character/artwork or model weights. Walk/run/action are controlled tests, not physical iPhone results or proof of semantic pose recovery. Midpoints rendered independently from the fixture motion function.\n');
console.log('Prepared original Phase 3C shaded walk/run/action fixtures and midpoint truth.');
