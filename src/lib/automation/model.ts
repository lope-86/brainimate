import type {Doc} from '$lib/core/types';
import type {AudioClip,LipCue} from '$lib/episode/model';
export const AUTOMATION_LIMITS={sources:8,scenes:24,lines:48,script:16000,json:64000,seconds:300};
export type Motion='source'|'hold'|'walk'|'run'|'jump';
export type Camera='source'|'wide'|'medium'|'close'|'track';
export interface ScriptLine {id:string;speaker:string;text:string;at?:number}
export interface Recipe {id:string;name:string;source:string;seconds:number;motion:Motion;motionSeconds?:number;actor:string;camera:Camera;transition:'cut'|'move'|'dip';lines:ScriptLine[]}
export interface Cast {name:string;source:string;rig:string}
export interface Plan {protocol:'brainimate.automation.v1';title:string;script:string;fps:12|24|30;fitDialogue:boolean;cast:Cast[];scenes:Recipe[]}
export interface DialogueBinding {line:string;text:string;asset:string;seconds:number}
export interface SavedSource {id:string;name:string;library:string;audio:AudioClip[];lips:LipCue[]}
export interface AutomationRecord {version:1;plan:Plan;sources:SavedSource[];music:AudioClip[];dialogue:DialogueBinding[];generated:{recipe:string;scene:string}[]}
const object=(x:unknown):x is Record<string,any>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const text=(x:unknown,max:number)=>typeof x==='string'&&x.length<=max;
const id=(x:unknown)=>typeof x==='string'&&/^[\w.:-]{1,128}$/.test(x);
const number=(x:unknown,min:number,max:number)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const fail=()=>{throw Error('Invalid or oversized automation plan. Keep the original and correct the marked fields.');};
export function validatePlan(value:unknown):Plan{
 if(!object(value)||JSON.stringify(value).length>AUTOMATION_LIMITS.json||value.protocol!=='brainimate.automation.v1'||!text(value.title,120)||!value.title.trim()||!text(value.script,16000)||![12,24,30].includes(value.fps)||typeof value.fitDialogue!=='boolean'||!Array.isArray(value.cast)||value.cast.length>64||!Array.isArray(value.scenes)||!value.scenes.length||value.scenes.length>24)fail();
 const p=value as Plan,ids=new Set<string>();let lines=0,total=0;const unique=(key:string)=>{if(!id(key)||ids.has(key))fail();ids.add(key);};
 for(const c of p.cast)if(!object(c)||!text(c.name,40)||!c.name.trim()||!id(c.source)||!id(c.rig))fail();
 if(new Set(p.cast.map(c=>c.source+'\n'+c.name.toLowerCase())).size!==p.cast.length)throw Error('Each character alias must identify one rig per source.');
 for(const s of p.scenes){if(!object(s)||!text(s.name,120)||!id(s.source)||!number(s.seconds,.5,30)||!['source','hold','walk','run','jump'].includes(s.motion)||s.motionSeconds!==undefined&&!number(s.motionSeconds,1,10)||!text(s.actor,40)||!['source','wide','medium','close','track'].includes(s.camera)||!['cut','move','dip'].includes(s.transition)||!Array.isArray(s.lines)||s.lines.length>8)fail();unique(s.id);total+=s.seconds;for(const l of s.lines){if(!object(l)||!text(l.speaker,40)||!l.speaker.trim()||!text(l.text,1000)||!l.text.trim()||l.at!==undefined&&!number(l.at,0,300))fail();unique(l.id);lines++;}}
 if(lines>48||total>300)throw Error('Automation supports 48 dialogue lines and five minutes.');return JSON.parse(JSON.stringify(p));
}
export function parsePlan(json:string):Plan{if(json.length>64000)fail();return validatePlan(JSON.parse(json));}
export function validateRecord(value:unknown,doc:Doc):AutomationRecord{
 if(!object(value)||value.version!==1||JSON.stringify(value).length>256000||!Array.isArray(value.sources)||value.sources.length>8||!Array.isArray(value.music)||value.music.length>8||!Array.isArray(value.dialogue)||value.dialogue.length>48||!Array.isArray(value.generated)||value.generated.length>24)fail();
 const r=value as AutomationRecord;validatePlan(r.plan);let clips=0;
 for(const s of r.sources){if(!object(s)||!id(s.id)||!id(s.library)||!text(s.name,120)||!Array.isArray(s.audio)||!Array.isArray(s.lips)||s.lips.length>512)fail();clips+=s.audio.length;}
 if(clips>128)fail();for(const c of [...r.music,...r.sources.flatMap(s=>s.audio)])if(!object(c)||!id(c.id)||!id(c.asset)||doc.assets[c.asset]?.type!=='audio'||!['dialogue','music','sfx'].includes(c.kind)||!number(c.start,0,300)||!number(c.offset,0,300)||!number(c.duration,.001,300)||!number(c.gain,0,2)||typeof c.muted!=='boolean')fail();
 for(const d of r.dialogue)if(!object(d)||!id(d.line)||!text(d.text,1000)||!id(d.asset)||doc.assets[d.asset]?.type!=='audio'||!number(d.seconds,.001,300))fail();
 for(const g of r.generated)if(!object(g)||!id(g.recipe)||!id(g.scene))fail();
 return r;
}
export const AUTOMATION_PROTOCOL={protocol:'brainimate.automation.v1',transport:'explicit JSON import/export; no remote listener',review:'validate → compile isolated draft → manual review → guarded Apply',motions:['source','hold','walk','run','jump'],cameras:['source','wide','medium','close','track'],transitions:['cut','move','dip'],limits:AUTOMATION_LIMITS,models:[],externalCalls:false} as const;
