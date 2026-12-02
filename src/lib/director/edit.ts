import type {DirectorTrack,DirectorShot} from './camera';
/** Swap adjacent camera segments without retiming a single artwork/pose key.
 * Both shot durations and the intervening gap are preserved. */
export function moveDirectorShot(track:DirectorTrack,id:string,direction:-1|1):DirectorTrack{
 const shots=[...track.shots].sort((a,b)=>a.from-b.from),index=shots.findIndex(s=>s.id===id),other=index+direction;
 if(index<0||other<0||other>=shots.length)return track;
 const first=Math.min(index,other),a=shots[first],b=shots[first+1],gap=b.from-a.to-1;
 const place=(shot:DirectorShot,from:number):DirectorShot=>{const offset=from-shot.from;return{...shot,from,to:shot.to+offset,keys:shot.keys.map(k=>({...k,frame:k.frame+offset}))};};
 shots.splice(first,2,place(b,a.from),place(a,a.from+(b.to-b.from+1)+gap));
 return{...track,shots:shots.map((s,i)=>i===0||shots[i-1].to+1!==s.from?{...s,transition:'cut',transitionFrames:0}:s)};
}
