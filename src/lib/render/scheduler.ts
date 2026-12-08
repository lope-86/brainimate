// Schedule dirty work once, rather than polling at display refresh while idle.
export function createRenderScheduler(draw:()=>void,host={request:(callback:FrameRequestCallback)=>globalThis.requestAnimationFrame(callback),cancel:(id:number)=>globalThis.cancelAnimationFrame(id),hidden:()=>document.hidden}){
 let pending:number|null=null,closed=false;
 const invalidate=()=>{if(closed||pending!==null||host.hidden())return;pending=host.request(()=>{pending=null;if(!closed&&!host.hidden())draw();});};
 const visibilityChanged=()=>{if(host.hidden()){if(pending!==null)host.cancel(pending);pending=null;}else invalidate();};
 return{invalidate,visibilityChanged,dispose(){closed=true;if(pending!==null)host.cancel(pending);pending=null;}};
}
