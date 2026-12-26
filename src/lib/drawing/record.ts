// Optional provenance only. Native artwork/keyframes remain authoritative.
import type {Doc} from '$lib/core/types';
export type CelStage='key'|'breakdown'|'inbetween'|'cleanup'|'hold';
export interface CelRecord {version:1;id:string;stage:CelStage;reference?:string;note:string;approved?:boolean}
export interface DrawingReference {id:string;name:string;notes:string;palette:string[];assets:string[]}
export interface DrawingCredits {author:string;method:'assistant-authored-vector'|'imported-art'|'local-model';license:string;notice:string;model?:string}
export interface DrawingProduction {version:1;story:string;credits:DrawingCredits;references:DrawingReference[]}
export const drawingId=(v:unknown):v is string=>typeof v==='string'&&/^[\w.:-]{1,128}$/.test(v);
export const boundedText=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length<=max;
export const finite=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export function validateDrawingRecord(value:unknown,doc:Doc):DrawingProduction {
 const p=value as DrawingProduction;
 if(!p||JSON.stringify(p).length>256*1024||p.version!==1||!boundedText(p.story,64000)||!p.credits||!boundedText(p.credits.author,240)||!p.credits.author.trim()||!['assistant-authored-vector','imported-art','local-model'].includes(p.credits.method)||!boundedText(p.credits.license,200)||!p.credits.license.trim()||!boundedText(p.credits.notice,8000)||p.credits.model!==undefined&&!boundedText(p.credits.model,500)||!Array.isArray(p.references)||p.references.length>128)throw Error('Invalid drawing production/reference record. Keep the original project.');
 const ids=new Set<string>();for(const r of p.references){if(!drawingId(r.id)||ids.has(r.id)||!boundedText(r.name,120)||!boundedText(r.notes,4000)||!Array.isArray(r.palette)||r.palette.length>64||r.palette.some(c=>!/^#[\da-f]{6}$/i.test(c))||!Array.isArray(r.assets)||r.assets.length>64||r.assets.some(id=>!drawingId(id)||doc.assets[id]?.type!=='image'))throw Error('Invalid or missing drawing reference asset.');ids.add(r.id);}
 return p;
}
export function validateCelRecord(v:unknown):CelRecord {const c=v as CelRecord;if(!c||c.version!==1||!drawingId(c.id)||!['key','breakdown','inbetween','cleanup','hold'].includes(c.stage)||!boundedText(c.note,1000)||c.reference!==undefined&&!drawingId(c.reference)||c.approved!==undefined&&typeof c.approved!=='boolean')throw Error('Invalid drawing cel metadata.');return c;}
