// Original MIT example. Reuses the approved six-second take without retiming its poses.
import type {Doc} from '$lib/core/types';
import {newId} from '$lib/core/ids';
import {makeAsset} from '$lib/core/assets';
import {bytesDataUrl} from '$lib/io/project';
import {checkAbort,breath} from '$lib/io/render';
import {createDirectorDemo} from '$lib/director/demo';
import {characterLayers} from '$lib/rig/character';
import {contentOf,mouthTargets,type EpisodeScene,type AudioClip} from './model';
import {wavBytes} from './audio';
const copy=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
export async function createEpisodeDemo(signal:AbortSignal,progress?:(done:number,total:number,label:string)=>void):Promise<Doc>{
 const action=await createDirectorDemo(signal,(d,t,l)=>progress?.(d,t,l)),opening=copy(action),closing=copy(action);
 const hold=(doc:Doc,end:boolean,length:number)=>{for(const layer of doc.layers){layer.length=length;layer.keyframes=[{...layer.keyframes[end?layer.keyframes.length-1:0],frame:0}];}doc.director={shots:[{id:newId(),name:end?'Quiet recovery':'Moonlit establishing',from:0,to:length-1,transition:'cut',transitionFrames:0,followRigId:null,keys:[{frame:0,x:320,y:195,zoom:end?1.38:1.04,roll:0,ease:'smooth'},{frame:length-1,x:end?322:328,y:200,zoom:end?1.15:1.18,roll:0,ease:'smooth'}]}],parallax:action.director!.parallax,impacts:[]};};
 hold(opening,false,96);hold(closing,true,192);checkAbort(signal);
 const scenes:EpisodeScene[]=[{id:newId(),name:'01 · Moonlit courtyard',frames:96,content:contentOf(opening),lips:[]},{id:newId(),name:'02 · The exchange',frames:144,content:contentOf(action),lips:[]},{id:newId(),name:'03 · A quiet reset',frames:192,content:contentOf(closing),lips:[]}];
 const doc:Doc={...opening,name:'Moonlit Exchange · 18-second episode',assets:{...action.assets},episode:{version:1,active:scenes[0].id,fps:24,scenes,library:[],audio:[]}};
 const rate=24000,add=(name:string,kind:AudioClip['kind'],sceneId:string|null,start:number,seconds:number,fn:(t:number,i:number)=>number,gain:number)=>{
  const samples=Float32Array.from({length:Math.ceil(seconds*rate)},(_,i)=>fn(i/rate,i)),asset=makeAsset('audio',name,bytesDataUrl(wavBytes({samples,sampleRate:rate}),'audio/wav'));doc.assets[asset.id]=asset;
  doc.episode!.audio.push({id:newId(),name,asset:asset.id,kind,sceneId,start,offset:0,duration:seconds,gain,muted:false});
 };
 progress?.(0,3,'Composing original local soundtrack');
 const notes=[220,261.63,329.63,293.66,196,246.94,293.66,261.63];
 add('Original moonlit arpeggio','music',null,0,18,t=>{const beat=Math.floor(t/.375),phase=t% .375,env=Math.min(1,phase/.018)*Math.exp(-phase*7)*Math.min(1,(18-t)/.8);return Math.sin(2*Math.PI*notes[beat%notes.length]*t)*env*.25;},.7);await breath();checkAbort(signal);
 for(const [frame,strength]of [[37,1],[81,.7]])add('Contact accent at action frame '+frame,'sfx',scenes[1].id,frame/24,.3,(t,i)=>{const noise=(((Math.imul(i+7,1103515245)+12345)>>>0)/4294967296*2-1);return (noise*.45+Math.sin(2*Math.PI*(90*t-80*t*t))*.5)*Math.exp(-t*22)*strength;},.8);
 progress?.(1,3,'Adding editable mouth timing guide');await breath();checkAbort(signal);
 // Nonverbal synthesized guide, not recorded speech or a voice model.
 const pulses=[[.1,.28],[.4,.57],[.7,.98],[1.25,1.44],[1.6,1.92]],mouth=mouthTargets(scenes[2].content)[0];
 add('Dialogue timing guide · nonverbal tones','dialogue',scenes[2].id,1.5,2.2,t=>{const pulse=pulses.find(([a,b])=>t>=a&&t<=b);if(!pulse)return 0;const env=Math.min(1,(t-pulse[0])/.025,(pulse[1]-t)/.03);return env*(Math.sin(2*Math.PI*160*t)*.15+Math.sin(2*Math.PI*800*t)*.07+Math.sin(2*Math.PI*1200*t)*.04);},.8);
 if(mouth)scenes[2].lips=pulses.map(([a,b],i)=>({id:newId(),target:mouth.id,from:Math.round((1.5+a)*24),to:Math.round((1.5+b)*24),shape:i%2?'wide':'open'}));
 const rig=action.layers.find(l=>l.type==='rig')!;
 doc.episode!.library=[{id:newId(),name:'Aki · native character',kind:'character',content:{...contentOf(action),layers:characterLayers(action,rig.id),director:undefined}},{id:newId(),name:'Moonlit courtyard',kind:'background',content:{...contentOf(action),layers:action.layers.filter(l=>action.director!.parallax[l.id]!==undefined),director:undefined}},{id:newId(),name:'Approved exchange · six seconds',kind:'animation',content:contentOf(action)}];
 progress?.(3,3,'Episode ready: 18 seconds, original audio and editable sources');return doc;
}
