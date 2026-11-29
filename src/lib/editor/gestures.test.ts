import { describe, expect, it } from 'vitest';
import { pinchView, touchPair } from './gestures';
import { ZOOM_MAX, ZOOM_MIN } from './view';

describe('two-finger navigation', () => {
  it('pans with the midpoint without changing scale', () => {
    const start = touchPair({ x: 10, y: 20 }, { x: 110, y: 20 });
    const now = touchPair({ x: 30, y: 50 }, { x: 130, y: 50 });
    expect(pinchView({ zoom: 2, panX: 5, panY: 7 }, start, now)).toEqual({ zoom: 2, panX: 25, panY: 37 });
  });
  it('anchors the same document point under a moving midpoint while pinching', () => {
    const v = { zoom: 1, panX: 10, panY: 10 };
    const start = touchPair({ x: 0, y: 50 }, { x: 100, y: 50 });
    const now = touchPair({ x: 0, y: 100 }, { x: 200, y: 100 });
    const next = pinchView(v, start, now);
    expect(next.zoom).toBe(2);
    expect((now.x - next.panX) / next.zoom).toBe((start.x - v.panX) / v.zoom);
    expect((now.y - next.panY) / next.zoom).toBe((start.y - v.panY) / v.zoom);
  });
  it('clamps extreme and coincident finger positions to valid finite views', () => {
    const start = touchPair({ x: 0, y: 0 }, { x: 0, y: 0 });
    const now = touchPair({ x: -10000, y: 0 }, { x: 10000, y: 0 });
    expect(pinchView({ zoom: 1, panX: 0, panY: 0 }, start, now).zoom).toBe(ZOOM_MAX);
    const small = pinchView({ zoom: 1, panX: 0, panY: 0 }, now, start);
    expect(small.zoom).toBe(ZOOM_MIN);
    expect(Number.isFinite(small.panX)).toBe(true);
  });
});
