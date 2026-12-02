import {get} from 'svelte/store';
import type {Doc} from '$lib/core/types';
import {saving} from '$lib/io/files';
import {serialize,projectFileName,PROJECT_EXT,PROJECT_MIME} from '$lib/io/project';
import {saveBlob,deliveryMessage} from '$lib/io/save';
import {checkpointCommitted} from '$lib/io/autosave';
export async function saveEpisodeCopy(doc:Doc){
 if(get(saving))throw new Error('A save is already running. Wait before downloading another copy.');saving.set(true);
 try{const pending=saveBlob(serialize(doc),projectFileName(doc.name),{ext:PROJECT_EXT,mime:PROJECT_MIME,description:'Editable brainIMATE episode'});void checkpointCommitted();const r=await pending;return r?deliveryMessage(r.fileName,r.delivery):'Episode download cancelled. Your project is retained.';}finally{saving.set(false);}
}
