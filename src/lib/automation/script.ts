import {newId} from '$lib/core/ids';
import {validatePlan,type Plan,type Recipe,type Cast,type Camera,type Motion} from './model';
const scene=(name:string,source:string,seconds=6):Recipe=>({id:newId(),name,source,seconds,motion:'hold',actor:'',camera:'wide',transition:'move',lines:[]});
export function parseScript(script:string,source:string,cast:Cast[],fps:Plan['fps']=24,previous?:Plan):Plan{
 if(script.length>16000)throw Error('Script exceeds 16,000 characters.');const p:Plan={protocol:'brainimate.automation.v1',title:'Untitled automation',script,fps,fitDialogue:true,cast,scenes:[]};let active:Recipe|undefined;
 for(const [index,raw]of script.split(/\r?\n/).entries()){const line=raw.trim();if(!line||line.startsWith('#'))continue;const colon=line.indexOf(':');if(colon<1)throw Error(`Line ${index+1}: use LABEL: value.`);const label=line.slice(0,colon).trim(),value=line.slice(colon+1).trim(),key=label.toUpperCase();
  try{if(key==='TITLE'){p.title=value;continue;}if(key==='SCENE'){active=scene(value,source);const old=previous?.scenes[p.scenes.length];if(old?.name===value)active.id=old.id;p.scenes.push(active);continue;}if(!active)throw Error('Start a SCENE before scene instructions.');
   if(key==='SOURCE')active.source=value;else if(key==='DURATION')active.seconds=Number(value.replace(/\s*(seconds?|s)$/i,''));else if(key==='MOTION')active.motion=value.toLowerCase() as Motion;else if(key==='MOTION DURATION')active.motionSeconds=Number(value.replace(/\s*(seconds?|s)$/i,''));else if(key==='ACTOR')active.actor=value;else if(key==='CAMERA')active.camera=value.toLowerCase() as Camera;else if(key==='TRANSITION')active.transition=value.toLowerCase() as Recipe['transition'];else if(cast.some(c=>c.name.toLowerCase()===label.toLowerCase()))active.lines.push({id:previous?.scenes[p.scenes.length-1]?.name===active.name&&previous?.scenes[p.scenes.length-1]?.lines[active.lines.length]?.text===value&&previous?.scenes[p.scenes.length-1]?.lines[active.lines.length]?.speaker.toLowerCase()===label.toLowerCase()?previous.scenes[p.scenes.length-1].lines[active.lines.length].id:newId(),speaker:cast.find(c=>c.name.toLowerCase()===label.toLowerCase())!.name,text:value});else throw Error(`Unknown instruction or unmapped character "${label}".`);
  }catch(e){throw Error(`Line ${index+1}: ${(e as Error).message}`);}
 }return validatePlan(p);
}
export function editInstructions(plan:Plan,instructions:string,source:string):Plan{
 if(instructions.length>8000)throw Error('Instructions exceed 8,000 characters.');const p=validatePlan(plan);
 const at=(n:string)=>{const s=p.scenes[Number(n)-1];if(!s)throw Error(`Scene ${n} does not exist.`);return s;};
 for(const raw of instructions.split(/\r?\n/)){const line=raw.trim().replace(/\.$/,'');if(!line)continue;let m:RegExpMatchArray|null;
  if(m=line.match(/^(?:add|create) (?:a )?scene "([^"]+)" for ([\d.]+) seconds?$/i))p.scenes.push(scene(m[1],source,Number(m[2])));
  else if(m=line.match(/^set scene (\d+) to ([\d.]+) seconds?$/i))at(m[1]).seconds=Number(m[2]);
  else if(m=line.match(/^make scene (\d+) (?:a )?(wide|medium|close|tracking|source) shot$/i))at(m[1]).camera=(m[2].toLowerCase()==='tracking'?'track':m[2].toLowerCase()) as Camera;
  else if(m=line.match(/^have (.+?) (walk|run|jump|hold|reuse) in scene (\d+)$/i)){const s=at(m[3]);s.actor=m[1];s.motion=(m[2].toLowerCase()==='reuse'?'source':m[2].toLowerCase()) as Motion;}
  else if(m=line.match(/^move scene (\d+) before scene (\d+)$/i)){const a=at(m[1]),b=at(m[2]);if(a!==b){p.scenes.splice(p.scenes.indexOf(a),1);p.scenes.splice(p.scenes.indexOf(b),0,a);}}
  else if(m=line.match(/^delete scene (\d+)$/i)){const a=at(m[1]);p.scenes.splice(p.scenes.indexOf(a),1);}
  else throw Error(`Unsupported instruction: ${raw.trim()}. Use a documented command; no change was applied.`);
 }return validatePlan(p);
}
