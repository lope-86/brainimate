import type {Doc,Symbol} from '$lib/core/types';
import type {ProPreview} from '$lib/editor/pro';
import {eachItem} from '$lib/core/library';
import {pruneAssets} from '$lib/core/assets';
import {isLayerShown} from '$lib/anim/timeline';
import {characterLayers} from '$lib/rig/character';
import {prepareCharacterRenderer} from './character-render';
// Include visible background/foreground and the transitive library they use.
// Hidden source bundles and unused saved profiles do not consume decode memory.
export function proRenderDoc(preview:ProPreview):Doc{
 const source=preview.request.doc,hidden=new Set(preview.request.options.kind==='action'?[]:characterLayers(source,preview.request.rigId!).map(l=>l.id)),combined=[...source.layers.map(l=>hidden.has(l.id)?{...l,visible:false}:l),...preview.take.layers],layers=combined.filter(l=>l.type!=='guide'&&isLayerShown(combined,l)),symbols:Record<string,Symbol>={};
 const queue:string[]=[];const visit=(ls:Doc['layers'])=>eachItem(ls,item=>{if(item.type==='instance'&&!symbols[item.symbol])queue.push(item.symbol);});visit(layers);
 while(queue.length){const id=queue.pop()!;if(symbols[id]||!source.symbols[id])continue;if(Object.keys(symbols).length>=128)throw new Error('Pro scene preview exceeds 128 referenced symbols. Simplify a preview copy; original library is retained.');symbols[id]=source.symbols[id];visit(symbols[id].layers);}
 return pruneAssets({...source,layers,symbols});
}
export async function prepareProRenderer(preview:ProPreview,signal:AbortSignal,restore:()=>Record<string,Symbol>){const doc=proRenderDoc(preview);return prepareCharacterRenderer(doc,doc.layers,signal,restore,true);}
