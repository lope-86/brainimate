<script lang="ts">
  import { dismissToast as dismiss, toasts, dialog } from '$lib/stores/app';

  const typeColors: Record<string, string> = {
    info: 'var(--accent)',
    success: 'var(--success)',
    warning: 'var(--warning)',
    error: 'var(--error)'
  };
</script>

{#if $toasts.length > 0}
  <div class="toast-container" class:behind-dialog={$dialog !== null}>
    {#each $toasts as toast (toast.id)}
      <div class="toast" role={toast.type === 'error' ? 'alert' : 'status'} aria-atomic="true" style="border-left-color: {typeColors[toast.type]}">
        <span>{toast.message}</span>
        <button class="close-btn" onclick={() => dismiss(toast.id)} aria-label="Close">&#xd7;</button>
      </div>
    {/each}
  </div>
{/if}

<style>
  .toast-container {
    position: fixed;
    top: 80px;
    right: 12px;
    z-index: 1100;
    display: flex;
    flex-direction: column;
    gap: 4px;
    pointer-events: none;
  }
  /* A transient notification must not cover modal actions, especially pinned phone footers. */
  .toast-container.behind-dialog { z-index: 900; }

  .toast {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    border-left: 2px solid var(--accent);
    color: var(--text-primary);
    font-size: 12px;
    animation: slide-in-right 150ms ease;
    min-width: 180px;
    max-width: 320px;
  }

  .toast span {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .close-btn {
    flex-shrink: 0;
    width: 18px;
    height: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--text-muted);
    font-size: 14px;
    line-height: 1;
  }

  @media (pointer: coarse), (max-width: 600px) {
    .toast-container { top: auto; bottom: max(12px, env(safe-area-inset-bottom)); right: max(8px, env(safe-area-inset-right)); left: max(8px, env(safe-area-inset-left)); max-height: 40dvh; overflow-y: auto; }
    .toast { min-width: 0; max-width: 100%; font-size: 14px; }
    .close-btn { width: 44px; height: 44px; font-size: 22px; }
  }

  .close-btn:hover {
    background: var(--bg-hover);
    color: var(--text-primary);
  }
</style>
