import {abortable} from '$lib/io/interpolation';
export interface DialogueRecording {file:Promise<File>;stop():void}
export async function recordDialogue(signal:AbortSignal):Promise<DialogueRecording>{
 if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw new Error('Microphone recording is unavailable here. Record dialogue in your device recorder and import the file.');
 const pending=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}).then(stream=>{if(signal.aborted)stream.getTracks().forEach(t=>t.stop());return stream;}),stream=await abortable(pending,signal),tracks=()=>stream.getTracks().forEach(t=>t.stop());
 if(signal.aborted){tracks();throw new DOMException('Recording cancelled','AbortError');}
 const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(type=>MediaRecorder.isTypeSupported(type)),recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined),parts:BlobPart[]=[];let size=0,timer:ReturnType<typeof setTimeout>;
 const file=new Promise<File>((resolve,reject)=>{const finish=()=>{clearTimeout(timer);signal.removeEventListener('abort',abort);tracks();};const abort=()=>{try{recorder.stop();}catch{}finish();reject(new DOMException('Recording cancelled','AbortError'));};signal.addEventListener('abort',abort,{once:true});recorder.onerror=()=>{finish();reject(new Error('Recording failed. Original project data is retained.'));};recorder.ondataavailable=event=>{size+=event.data.size;if(size>32*1024*1024){abort();return;}parts.push(event.data);};recorder.onstop=()=>{finish();if(signal.aborted)return;const type=recorder.mimeType,ext=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm';resolve(new File(parts,`Dialogue-recording.${ext}`,{type}));};recorder.start(250);timer=setTimeout(()=>{if(recorder.state==='recording')recorder.stop();},60000);});
 return {file,stop(){if(recorder.state==='recording')recorder.stop();}};
}
