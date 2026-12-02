/// <reference lib="webworker" />
import { blendIntermediate, matchTranslation, preparePair, type InterpolationMode, type Pixels } from '$lib/anim/interpolation';
import { prepareLocalFlow, warpLocalFlow, type FlowOptions, type FlowQuality } from '$lib/anim/optical-flow';
const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.onmessage = (event: MessageEvent<{ from: Pixels; to: Pixels; count: number; mode: InterpolationMode; range: number; times: number[]; flowQuality?: FlowQuality; contentBounds?:boolean; poseModel?:FlowOptions['poseModel'];overlap?:FlowOptions['overlap'];detailLock?:FlowOptions['detailLock'] }>) => {
  try {
    const { from, to, count, mode, range, times, flowQuality } = event.data;
    if (!Number.isInteger(count) || count < 1 || count > 8 || !['motion','dissolve','flow'].includes(mode) || times?.length !== count || times.some((t, i) => !Number.isFinite(t) || t <= 0 || t >= 1 || (i > 0 && t <= times[i - 1]))) throw new Error('Use 1–8 in-betweens per pair.');
    const pair = preparePair(from, to);
    scope.postMessage({type:'progress',done:0,total:count,stage:mode==='flow'?'Tracking local motion in both directions…':'Matching rigid motion…'});
    const flow=mode==='flow'?prepareLocalFlow(pair,range,flowQuality,{contentBounds:event.data.contentBounds===true,poseModel:event.data.poseModel,overlap:event.data.overlap,detailLock:event.data.detailLock}):undefined;
    const match=flow ? {dx:0,dy:0,error:flow.report.error,mismatch:1-flow.report.coverage,localMismatch:1-flow.report.localCoverage,reliable:flow.report.reliable} : matchTranslation(pair,range);
    if(flow&&!flow.report.reliable){
      const r=flow.report;
      scope.postMessage({type:'rejected',error:`Too little consistent local motion. ${r.tracks}/${r.candidates} tracks matched; ${(r.coverage*100).toFixed(1)}% foreground support, ${(r.localCoverage*100).toFixed(1)}% in the weakest populated area. Try smaller pose changes or explicitly select Balanced matching. Hidden or redrawn body parts cannot be reconstructed; no frames were applied.`});return;
    }
    if (mode === 'motion' && !match.reliable) {
      scope.postMessage({ type: 'rejected', match, error: 'These drawings do not align reliably as a whole image. Try Local pose flow for small pose changes. Dissolve comparison can ghost.' });
      return;
    }
    const frames: Pixels[] = [];
    for (let i = 1; i <= count; i++) {
      frames.push(flow?warpLocalFlow(flow,times[i-1]):blendIntermediate(pair, times[i - 1], mode === 'motion' ? match.dx : 0, mode === 'motion' ? match.dy : 0));
      scope.postMessage({ type: 'progress', done: i, total: count });
    }
    scope.postMessage({ type: 'complete', frames, match, flow:flow?.report }, frames.map((f) => f.data.buffer as ArrayBuffer));
  } catch (error) { scope.postMessage({ type: 'error', error: error instanceof Error ? error.message : 'Local interpolation failed.' }); }
};
