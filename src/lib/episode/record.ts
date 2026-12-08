import {abortable} from '$lib/io/interpolation';
export interface DialogueRecording {file:Promise<File>;stop():void}
const hidden=()=>typeof document!=='undefined'&&document.hidden;
const cancelled=()=>new DOMException('Recording cancelled or paused while the app was hidden','AbortError');
export async function recordDialogue(signal:AbortSignal):Promise<DialogueRecording>{
 if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw Error('Microphone recording is unavailable here. Record dialogue in your device recorder and import the file.');
 const pending=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}).then(stream=>{if(signal.aborted||hidden()){stream.getTracks().forEach(t=>t.stop());throw cancelled();}return stream;}),stream=await abortable(pending,signal),tracks=()=>stream.getTracks().forEach(t=>t.stop());
 if(signal.aborted||hidden()){tracks();throw cancelled();}
 const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(type=>MediaRecorder.isTypeSupported(type));let recorder:MediaRecorder;
 try{recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);}catch(error){tracks();throw error;}
 const parts:Blob[]=[];let size=0,timer:ReturnType<typeof setTimeout>|undefined,settled=false,stopCapture=()=>{};
 const file=new Promise<File>((resolve,reject)=>{
  const cleanup=()=>{clearTimeout(timer);signal.removeEventListener('abort',abort);if(typeof document!=='undefined')document.removeEventListener('visibilitychange',background);recorder.ondataavailable=null;recorder.onstop=null;recorder.onerror=null;tracks();};
  const fail=(error:unknown)=>{if(settled)return;settled=true;try{if(recorder.state==='recording')recorder.stop();}catch{}cleanup();reject(error);};
  stopCapture=()=>{try{if(!settled&&recorder.state==='recording')recorder.stop();}catch(error){fail(error);}};const abort=()=>fail(cancelled()),background=()=>{if(hidden())stopCapture();};
  signal.addEventListener('abort',abort,{once:true});if(typeof document!=='undefined')document.addEventListener('visibilitychange',background);
  recorder.onerror=()=>fail(Error('Recording failed. Original project data is retained.'));
  recorder.ondataavailable=event=>{if(settled)return;size+=event.data.size;if(size>32*1024*1024){fail(Error('Recording exceeds 32 MiB. Use a shorter take; your project is retained.'));return;}parts.push(event.data);};
  recorder.onstop=()=>{if(settled)return;if(signal.aborted){fail(cancelled());return;}settled=true;const type=recorder.mimeType||parts.find(p=>p.type)?.type||mime||'audio/webm',ext=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm';cleanup();if(!size)reject(Error('No audio was captured. Try a longer recording or import a device recording.'));else resolve(new File(parts,`Dialogue-recording.${ext}`,{type}));};
  try{recorder.start(250);if(!settled)timer=setTimeout(stopCapture,60000);}catch(error){fail(error);}
 });return{file,stop(){stopCapture();}};
}
