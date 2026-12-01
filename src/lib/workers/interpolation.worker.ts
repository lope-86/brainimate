/// <reference lib="webworker" />
import { blendIntermediate, matchTranslation, preparePair, type InterpolationMode, type Pixels } from '$lib/anim/interpolation';
const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.onmessage = (event: MessageEvent<{ from: Pixels; to: Pixels; count: number; mode: InterpolationMode; range: number; times: number[] }>) => {
  try {
    const { from, to, count, mode, range, times } = event.data;
    if (!Number.isInteger(count) || count < 1 || count > 8 || !['motion','dissolve'].includes(mode) || times?.length !== count || times.some((t, i) => !Number.isFinite(t) || t <= 0 || t >= 1 || (i > 0 && t <= times[i - 1]))) throw new Error('Use 1–8 in-betweens per pair.');
    const pair = preparePair(from, to), match = matchTranslation(pair, range);
    if (mode === 'motion' && !match.reliable) {
      scope.postMessage({ type: 'rejected', match, error: 'These drawings do not align reliably. Try closely matched artwork, or use Dissolve comparison and inspect for ghosts.' });
      return;
    }
    const frames: Pixels[] = [];
    for (let i = 1; i <= count; i++) {
      frames.push(blendIntermediate(pair, times[i - 1], mode === 'motion' ? match.dx : 0, mode === 'motion' ? match.dy : 0));
      scope.postMessage({ type: 'progress', done: i, total: count });
    }
    scope.postMessage({ type: 'complete', frames, match }, frames.map((f) => f.data.buffer as ArrayBuffer));
  } catch (error) { scope.postMessage({ type: 'error', error: error instanceof Error ? error.message : 'Local interpolation failed.' }); }
};
