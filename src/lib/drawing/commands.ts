import {validateDrawingPlan,type Drawing,type DrawingLayer,type DrawingPlan,type CelDrawing} from './plan';
import type {DrawingReference} from './record';
export type DrawingCommand=
 |{op:'create-layer';layer:DrawingLayer}
 |{op:'create-cel';layer:string;cel:CelDrawing}
 |{op:'draw';layer:string;cel:string;drawing:Drawing}
 |{op:'replace-cel';layer:string;cel:string;replacement:CelDrawing}
 |{op:'copy-cel';layer:string;cel:string;id:string;at:number;hold:number}
 |{op:'set-exposure';layer:string;cel:string;at:number;hold:number}
 |{op:'add-reference';reference:DrawingReference};
// Atomic, data-only drawing operations. Callers keep human approval/revision guards at Apply.
export function drawingCommands(base:DrawingPlan,commands:readonly DrawingCommand[],allowApprovedReplacement=false):DrawingPlan {
 validateDrawingPlan(base);if(!Array.isArray(commands)||commands.length>4096||JSON.stringify(commands).length>12*1024*1024)throw Error('Drawing command batch is too large.');const p=structuredClone(base);
 for(const cmd of commands){if(!cmd||typeof cmd!=='object')throw Error('Unsupported drawing command.');if(cmd.op==='create-layer'){p.layers.push(structuredClone(cmd.layer));continue;}if(cmd.op==='add-reference'){p.references.push(structuredClone(cmd.reference));continue;}const layer=p.layers.find(l=>l.id===cmd.layer);if(!layer)throw Error('Drawing layer is unavailable: '+cmd.layer);if(cmd.op==='create-cel'){layer.cels.push(structuredClone(cmd.cel));layer.cels.sort((a,b)=>a.at-b.at);continue;}const cel=layer.cels.find(c=>c.id===cmd.cel);if(!cel)throw Error('Drawing cel is unavailable: '+cmd.cel);
  if(cel.approved&&cmd.op!=='copy-cel'&&!allowApprovedReplacement)throw Error('This cel is approved. Create a new candidate or explicitly allow its correction.');
  switch(cmd.op){case'draw':cel.art.push(structuredClone(cmd.drawing));break;case'replace-cel':layer.cels[layer.cels.indexOf(cel)]=structuredClone(cmd.replacement);break;case'copy-cel':layer.cels.push({...structuredClone(cel),id:cmd.id,at:cmd.at,hold:cmd.hold,approved:false});break;case'set-exposure':cel.at=cmd.at;cel.hold=cmd.hold;break;default:throw Error('Unsupported drawing command. No changes were applied.');}layer.cels.sort((a,b)=>a.at-b.at);
 }return validateDrawingPlan(p);
}
