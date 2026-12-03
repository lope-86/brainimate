import type {Doc} from '$lib/core/types';
import {makeAsset} from '$lib/core/assets';
import {parse,bytesDataUrl} from '$lib/io/project';
import {checkAbort} from '$lib/io/render';
import {AudioSession,wavBytes,importAudio} from '$lib/episode/audio';
import {newId} from '$lib/core/ids';
import {catalogOf} from './catalog';
import {parseScript} from './script';
import type {DialogueBinding} from './model';
export async function loadAutomationExample(signal:AbortSignal,progress:(label:string)=>void=()=>{}){
 const get=async(path:string)=>{const r=await fetch(path,{signal});if(!r.ok)throw Error('An original example source could not load. Your project is retained.');return r;};
 progress('Opening retained approved artwork and choreography');const doc:Doc=(await parse(await(await get('/examples/reliability/synchronized-dialogue.brainimate')).blob())).doc,script=await(await get('/examples/automation/lantern-watch.script.txt')).text();checkAbort(signal);
 // Original local score; the existing waveform/mixer/exporter are reused.
 const rate=24000,notes=[220,261.63,329.63,293.66,196,246.94,293.66,261.63],samples=Float32Array.from({length:42*rate},(_,i)=>{const t=i/rate,phase=t%.375,env=Math.min(1,t/.2,(42-t)/.8,phase/.018)*Math.exp(-phase*7);return Math.sin(2*Math.PI*notes[Math.floor(t/.375)%notes.length]*t)*env*.06;}),music=makeAsset('audio','Original Lantern Watch score',bytesDataUrl(wavBytes({samples,sampleRate:rate}),'audio/wav'));doc.assets[music.id]=music;doc.episode!.audio=doc.episode!.audio.filter(c=>c.kind!=='music');doc.episode!.audio.push({id:newId(),name:music.name,asset:music.id,kind:'music',sceneId:null,start:0,offset:0,duration:42,gain:1,muted:false});
 const catalog=catalogOf(doc),source=catalog.sources[1]??catalog.sources[0],plan=parseScript(script,source.id,catalog.cast),files=['aki-1','aki-2','ren-3','ren-4','aki-5','ren-6','aki-7'],bindings:DialogueBinding[]=[],session=new AudioSession();
 try{for(const [i,line]of plan.scenes.flatMap(s=>s.lines).entries()){checkAbort(signal);progress(`Binding original spoken line ${i+1}/${files.length}`);const file=new File([await(await get(`/examples/automation/${files[i]}.wav`)).blob()],files[i]+'.wav',{type:'audio/wav'}),audio=await importAudio(file,signal,session);doc.assets[audio.asset.id]=audio.asset;bindings.push({line:line.id,text:line.text,asset:audio.asset.id,seconds:audio.seconds});}}finally{session.dispose();}
 return{doc,catalog,script,plan,bindings,source:source.id};
}
