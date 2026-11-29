import type { View } from '$lib/stores/app';
import type { Vec } from '$lib/core/types';
import { clampZoom } from './view';

export function touchPair(a: Vec, b: Vec) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
}

// the document point at the original midpoint follows the moving midpoint, even at zoom limits
export function pinchView(view: View, start: ReturnType<typeof touchPair>, now: ReturnType<typeof touchPair>): View {
  const zoom = clampZoom(view.zoom * now.distance / start.distance);
  return { zoom, panX: now.x - (start.x - view.panX) * zoom / view.zoom,
    panY: now.y - (start.y - view.panY) * zoom / view.zoom };
}
