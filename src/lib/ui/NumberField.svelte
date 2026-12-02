<script lang="ts">
  // oninput fires all through a drag so the preview follows, onchange once the value settles
  let {
    value,
    onchange,
    oninput,
    min,
    max,
    step = 1,
    unit = '',
    precision = 2,
    disabled = false,
    label
  }: {
    value: number;
    onchange: (value: number) => void;
    oninput?: (value: number) => void;
    min?: number;
    max?: number;
    step?: number;
    unit?: string;
    precision?: number;
    disabled?: boolean;
    label?: string;
  } = $props();

  let editing = $state(false);
  let dragging = $state(false);
  let draft = $state('');
  let input = $state<HTMLInputElement | null>(null);

  const display = $derived(format(value));

  function format(n: number): string {
    if (!Number.isFinite(n)) return '0';
    const fixed = n.toFixed(precision);
    return precision > 0 ? fixed.replace(/\.?0+$/, '') : fixed;
  }

  function clamp(n: number): number {
    if (!Number.isFinite(n)) return value;
    // the grid starts at the minimum, or 0.1..30 in steps of 0.5 would snap 0.1 down to zero
    const base = min ?? 0;
    let snapped = step > 0 ? base + Math.round((n - base) / step) * step : n;
    if (min !== undefined && snapped < min) snapped = min;
    if (max !== undefined && snapped > max) snapped = max;
    return Number(snapped.toFixed(6));
  }

  function commit(n: number) {
    onchange(clamp(n));
  }

  function startEdit() {
    if (disabled) return;
    draft = format(value);
    editing = true;
    queueMicrotask(() => {
      input?.focus();
      input?.select();
    });
  }

  function commitDraft() {
    editing = false;
    const text = draft.replace(',', '.').replace(/[^0-9.eE+-]/g, '').trim();
    // an empty or bad entry keeps the old value, never a silent zero or NaN
    if (!text) return;
    const parsed = Number(text);
    if (Number.isFinite(parsed)) commit(parsed);
  }

  function onpointerdown(e: PointerEvent) {
    if (disabled || editing || e.button !== 0 || !e.isPrimary) return;
    const el = e.currentTarget as HTMLElement;
    const startX = e.clientX;
    const startY = e.clientY;
    const touch = e.pointerType === 'touch';
    const startValue = value;
    let moved = false;
    el.setPointerCapture(e.pointerId);

    function move(ev: PointerEvent) {
      if (ev.pointerId !== e.pointerId) return;
      // A finger drag scrolls the panel. Tap to type; mouse scrubbing remains unchanged.
      if (touch) { if (Math.hypot(ev.clientX-startX,ev.clientY-startY)>8) moved=true; return; }
      const dx = ev.clientX - startX;
      if (!moved && Math.abs(dx) < 3) return;
      moved = true;
      dragging = true;
      const scale = ev.shiftKey ? 0.1 : 1;
      const next = clamp(startValue + dx * step * scale);
      if (oninput) oninput(next);
      else onchange(next);
    }

    function up(ev: PointerEvent) {
      if (ev.pointerId !== e.pointerId) return;
      cleanup();
      if (touch) { if (!moved) startEdit(); return; }
      if (moved) {
        const dx = ev.clientX - startX;
        const scale = ev.shiftKey ? 0.1 : 1;
        commit(startValue + dx * step * scale);
      } else {
        startEdit();
      }
    }

    function cleanup() {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', cancel);
      el.removeEventListener('lostpointercapture', cancel);
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      dragging = false;
    }

    function cancel(ev: PointerEvent) {
      if (ev.pointerId === e.pointerId) cleanup();
    }

    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('lostpointercapture', cancel);
  }

  function onkeydown(e: KeyboardEvent) {
    if (disabled) return;
    const factor = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      commit(value + step * factor);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      commit(value - step * factor);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      startEdit();
    }
  }

  function oneditkeydown(e: KeyboardEvent) {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      commitDraft();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      editing = false;
    }
  }
</script>

{#if editing}
  <input
    class="number-input"
    inputmode="decimal"
    bind:this={input}
    bind:value={draft}
    onkeydown={oneditkeydown}
    onblur={commitDraft}
    aria-label={label} />
{:else}
  <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
  <span
    class="number"
    class:dragging
    class:disabled
    role="spinbutton"
    aria-label={label}
    aria-valuenow={value}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-disabled={disabled}
    tabindex={disabled ? -1 : 0}
    {onpointerdown}
    {onkeydown}>{display}{unit}</span>
{/if}

<style>
  .number,
  .number-input {
    display: block;
    width: 100%;
    padding: 3px 6px;
    font-family: var(--font-editor);
    font-size: 11.5px;
    line-height: 16px;
    color: var(--accent);
    background: var(--bg-elevated);
    border: 1px solid transparent;
    border-bottom-color: var(--border);
    outline: none;
    text-align: right;
    user-select: none;
    cursor: ew-resize;
  }

  .number:hover:not(.disabled),
  .number.dragging {
    border-bottom-color: var(--accent);
  }

  .number:focus-visible {
    border-color: var(--accent);
  }

  .number.disabled {
    color: var(--text-muted);
    cursor: default;
  }

  .number-input {
    cursor: text;
    color: var(--text-primary);
    border-color: var(--accent);
  }

  @media (pointer: coarse) {
    .number {
      min-height: 44px;
      padding-top: 12px;
      padding-bottom: 12px;
      touch-action: pan-y;
    }
    .number-input { min-height:44px; font-size:16px; }
  }
</style>
