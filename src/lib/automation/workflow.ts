import {frame} from '$lib/stores/app';
import {editEpisode} from '$lib/episode/workflow';
import {currentDirector,type DirectorRequest} from '$lib/director/workflow';
import type {Doc} from '$lib/core/types';
export function applyAutomation(doc:Doc,request:DirectorRequest){if(!currentDirector(request))throw Error('Newer edits were kept. Regenerate before applying automation.');editEpisode('Apply reviewed automation episode',(_e,d)=>Object.assign(d,JSON.parse(JSON.stringify(doc))),request);frame.set(0);}
