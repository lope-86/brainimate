import {StreamTarget,type Target} from 'mediabunny';
// Sparse chunks support muxer header rewrites without a second whole-file ArrayBuffer.
export class VideoChunks {
 readonly chunks=new Map<number,Uint8Array>();length=0;
 constructor(readonly limit=64*1024*1024,readonly block=1024*1024){}
 write(data:Uint8Array,position:number){if(!Number.isSafeInteger(position)||position<0||position+data.length>this.limit)throw new Error('Video exceeds the 64 MiB mobile download budget. Export fewer scenes or use a smaller resolution. Your project is retained.');let offset=0;while(offset<data.length){const at=position+offset,index=Math.floor(at/this.block),inside=at%this.block,count=Math.min(data.length-offset,this.block-inside);let chunk=this.chunks.get(index);if(!chunk){chunk=new Uint8Array(this.block);this.chunks.set(index,chunk);}chunk.set(data.subarray(offset,offset+count),inside);offset+=count;}this.length=Math.max(this.length,position+data.length);}
 blob(mime:string){const parts:Uint8Array<ArrayBuffer>[]=[];for(let i=0;i<Math.ceil(this.length/this.block);i++){const chunk=this.chunks.get(i)??new Uint8Array(this.block);parts.push(chunk.subarray(0,Math.min(this.block,this.length-i*this.block)) as Uint8Array<ArrayBuffer>);}return new Blob(parts,{type:mime});}
 clear(){this.chunks.clear();this.length=0;}
}
export interface VideoDestination {target:Target;finish(mime:string):Promise<Blob>;abort():Promise<void>}
export function chunkedVideoDestination(limit=64*1024*1024):VideoDestination {
 const chunks=new VideoChunks(limit),stream=new WritableStream<{type:'write';data:Uint8Array;position:number}>({write(value){chunks.write(value.data,value.position);}});
 return {target:new StreamTarget(stream,{chunked:true,chunkSize:1024*1024}),async finish(mime){const blob=chunks.blob(mime);chunks.clear();return blob;},async abort(){chunks.clear();}};
}
