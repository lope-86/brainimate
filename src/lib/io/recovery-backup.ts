import {get} from 'svelte/store';
import {saving} from './files';
import {saveBlob,deliveryMessage} from './save';
import {projectFileName,PROJECT_EXT,PROJECT_MIME} from './project';
import type {Snapshot} from './autosave';
// Download the exact checkpoint bytes; never restore, rename or mark current work saved.
export async function downloadRecoveryBackup(copy:Snapshot){if(get(saving))throw Error('A save is already in progress. Wait before downloading a backup.');saving.set(true);try{const time=Number.isFinite(copy.time)?new Date(copy.time).toISOString().replace(/[:.]/g,'-'):'undated',name=projectFileName(`${copy.name||'Recovered project'} · backup ${time}`),receipt=await saveBlob(copy.blob,name,{ext:PROJECT_EXT,mime:PROJECT_MIME,description:'Original editable brainIMATE recovery backup'});return receipt?deliveryMessage(receipt.fileName,receipt.delivery)+' This is the selected checkpoint; newer edits stay in the open project.':'Backup download cancelled. Browser copies and current work are retained.';}finally{saving.set(false);}}
