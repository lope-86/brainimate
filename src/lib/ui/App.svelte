<script lang="ts">
  import { onMount } from 'svelte';
  import {pauseWhenHidden} from '$lib/pwa/lifecycle';
  import {pause} from '$lib/anim/playback';
  import TopBar from './TopBar.svelte';
  import MenuBar from './MenuBar.svelte';
  import Toolbar from './Toolbar.svelte';
  import StageBar from './StageBar.svelte';
  import Stage from './Stage.svelte';
  import Dock from './Dock.svelte';
  import Resizer from './Resizer.svelte';
  import StatusBar from './StatusBar.svelte';
  import ContextMenu from './ContextMenu.svelte';
  import Dialogs from './Dialogs.svelte';
  import Timeline from './timeline/Timeline.svelte';
  import { MAX_DOCK, MAX_TIMELINE, MIN_DOCK, MIN_TIMELINE, preferences, setGroup } from '$lib/stores/preferences';
  import { toggleOnion } from '$lib/editor/commands';
  import { installShortcuts } from '$lib/editor/shortcuts';
  import { filesPicked, importFiles, setImportInput } from '$lib/editor/importer';
  import { installUnloadGuard, startup } from '$lib/io/files';
  import { installSettings } from '$lib/editor/settings';
  import { installTooltips } from './tooltips';
  import { installAutosave } from '$lib/io/autosave';

  // what the stage keeps at the least when the dock or the timeline grow
  const MIN_STAGE_W = 320;
  const MIN_STAGE_H = 160;

  let mainWidth = $state(0);
  let mainHeight = $state(0);
  let mobile = $state(false);
  let mobileTimeline = $state(true);
  let mobileDock = $state(false);

  const panels = $derived({ ...$preferences.panels, right: $preferences.toolbar.side === 'right' });
  const showTimeline = $derived(mobile ? mobileTimeline : panels.timeline);
  // the toolbar column sits left or right of the stage, the timeline row goes away when it is hidden
  const grid = $derived.by(() => {
    const tools = $preferences.toolbar.buttons === 'small' ? '28px' : 'var(--toolbar-h)';
    const cols = panels.right
      ? `minmax(0, 1fr) ${tools} 3px ${panels.dockWidth}px`
      : `${tools} minmax(0, 1fr) 3px ${panels.dockWidth}px`;
    const rows = panels.timeline ? `minmax(0, 1fr) 3px ${panels.timelineHeight}px` : 'minmax(0, 1fr)';
    return `grid-template-columns: ${cols}; grid-template-rows: ${rows}`;
  });

  function resizeDock(delta: number) {
    const limit = Math.min(MAX_DOCK, mainWidth - MIN_STAGE_W);
    setGroup('panels', { dockWidth: Math.max(MIN_DOCK, Math.min(panels.dockWidth - delta, limit)) });
  }

  function resizeTimeline(delta: number) {
    const limit = Math.min(MAX_TIMELINE, mainHeight - MIN_STAGE_H);
    setGroup('panels', { timelineHeight: Math.max(MIN_TIMELINE, Math.min(panels.timelineHeight - delta, limit)) });
  }

  let importInput = $state<HTMLInputElement | null>(null);

  onMount(() => {
    const narrow = window.matchMedia('(max-width: 900px)');
    const shortLandscape = window.matchMedia('(max-width: 900px) and (orientation: landscape) and (max-height: 560px)');
    let wasLandscape = shortLandscape.matches;
    function updateLayout() {
      mobile = narrow.matches;
      // a phone turned sideways starts with room to draw; the switches can reopen either panel
      if (shortLandscape.matches !== wasLandscape) {
        mobileTimeline = !shortLandscape.matches;
        mobileDock = false;
      }
      wasLandscape = shortLandscape.matches;
    }
    mobileTimeline = !shortLandscape.matches;
    updateLayout();
    narrow.addEventListener('change', updateLayout);
    shortLandscape.addEventListener('change', updateLayout);
    setImportInput(importInput);
    const off = installShortcuts();
    const offVisibility=pauseWhenHidden(pause);
    const offAutosave = installAutosave();
    const offGuard = installUnloadGuard();
    const offSettings = installSettings();
    const offTips = installTooltips();
    void startup();
    return () => {
      narrow.removeEventListener('change', updateLayout);
      shortLandscape.removeEventListener('change', updateLayout);
      off();
      offVisibility();
      offSettings();
      offTips();
      offAutosave();
      offGuard();
      setImportInput(null);
    };
  });

  // files dropped outside the stage, a project opens and pictures land in the middle
  function hasFiles(e: DragEvent): boolean {
    return [...(e.dataTransfer?.types ?? [])].includes('Files');
  }

  function ondragover(e: DragEvent) {
    if (!hasFiles(e) || e.defaultPrevented) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  }

  function ondrop(e: DragEvent) {
    // the stage already took what was dropped on it
    if (e.defaultPrevented) return;
    const files = [...(e.dataTransfer?.files ?? [])];
    if (files.length === 0) return;
    e.preventDefault();
    void importFiles(files);
  }
</script>

<svelte:window {ondragover} {ondrop} />

<div class="editor-app">
  <TopBar />
  <MenuBar />

  <main
    class="main-area"
    class:right={panels.right}
    class:no-timeline={!showTimeline}
    class:mobile-dock-open={mobileDock}
    bind:clientWidth={mainWidth}
    bind:clientHeight={mainHeight}
    style={grid}>
    <div class="toolbar-area">
      <Toolbar />
      <div class="mobile-panel-switches" role="group" aria-label="Mobile editor controls">
        <button class="mobile-onion" aria-label="Onion Skin" aria-pressed={$preferences.timeline.onion}
          title="Show adjacent frames while paused" onclick={toggleOnion}>Onion Skin</button>
        <button
          aria-expanded={mobileTimeline}
          aria-controls="editor-timeline"
          onclick={() => (mobileTimeline = !mobileTimeline)}>Timeline</button>
        <button
          aria-expanded={mobileDock}
          aria-controls="editor-dock"
          onclick={() => (mobileDock = !mobileDock)}>Panels</button>
      </div>
    </div>

    <section class="stage-area" data-panel="stage">
      <StageBar />
      <Stage />
    </section>

    <div class="rz rz-v">
      <Resizer onresize={resizeDock} />
    </div>

    <div class="dock-area" id="editor-dock" data-panel="dock">
      <div class="mobile-dock-head">
        <span>Properties and panels</span>
        <button aria-label="Close panels" onclick={() => (mobileDock = false)}>Close</button>
      </div>
      <Dock />
    </div>

    {#if showTimeline}
      <div class="rz rz-h">
        <Resizer direction="horizontal" onresize={resizeTimeline} />
      </div>
    {/if}
    <div class="timeline-area" id="editor-timeline" data-panel="timeline" hidden={!showTimeline}>
      {#if showTimeline}<Timeline />{/if}
    </div>
  </main>

  <StatusBar />
</div>

<ContextMenu />
<Dialogs />
<input
  class="import-input"
  type="file"
  aria-label="Import file"
  tabindex="-1"
  bind:this={importInput}
  onchange={(e) => filesPicked([...(e.currentTarget.files ?? [])])}
  oncancel={() => filesPicked([])} />

<style>
  .import-input {
    display: none;
  }

  .editor-app {
    height: 100vh;
    height: 100dvh;
    padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);
    display: flex;
    flex-direction: column;
    background: var(--bg-deep);
    overflow: hidden;
  }

  .mobile-panel-switches,
  .mobile-dock-head {
    display: none;
  }

  .main-area {
    position: relative;
    flex: 1;
    min-height: 0;
    display: grid;
    overflow: hidden;
  }

  /* the tools run the full height, next to the timeline as well */
  .toolbar-area {
    grid-column: 1;
    grid-row: 1 / 4;
    min-height: 0;
  }

  .stage-area {
    grid-column: 2;
    grid-row: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  .rz {
    display: flex;
  }

  .rz-v {
    grid-column: 3;
    grid-row: 1 / 4;
  }

  .rz-h {
    grid-column: 2;
    grid-row: 2;
  }

  .rz-h :global(.resizer) {
    flex: 1;
  }

  .dock-area {
    grid-column: 4;
    grid-row: 1 / 4;
    min-width: 0;
    min-height: 0;
  }

  .timeline-area {
    grid-column: 2;
    grid-row: 3;
    min-width: 0;
    min-height: 0;
  }

  /* the toolbar on the right: the stage and the timeline take the first column */
  .main-area.right .toolbar-area {
    grid-column: 2;
  }

  .main-area.right .stage-area,
  .main-area.right .rz-h,
  .main-area.right .timeline-area {
    grid-column: 1;
  }

  .main-area.no-timeline .toolbar-area,
  .main-area.no-timeline .rz-v,
  .main-area.no-timeline .dock-area {
    grid-row: 1;
  }

  /* mobile panel visibility stays local, so returning to desktop restores its workspace */
  @media (max-width: 900px) {
    .main-area {
      grid-template-columns: minmax(0, 1fr) !important;
      grid-template-rows: var(--toolbar-h) minmax(0, 1fr) min(190px, 30%) !important;
    }

    .main-area.no-timeline {
      grid-template-rows: var(--toolbar-h) minmax(0, 1fr) !important;
    }

    .rz {
      display: none;
    }

    .main-area .toolbar-area {
      grid-column: 1;
      grid-row: 1;
      display: flex;
      min-width: 0;
      border-bottom: 1px solid var(--border);
    }

    .toolbar-area :global(.toolbar) {
      flex: 1;
      min-width: 0;
    }

    .mobile-panel-switches {
      display: flex;
      flex-shrink: 0;
      background: var(--bg-surface);
      border-left: 1px solid var(--border);
    }

    .mobile-panel-switches button {
      min-width: 58px;
      min-height: 44px;
      padding: 0 6px;
      font-size: 11px;
    }

    .mobile-panel-switches .mobile-onion {
      min-width: 94px;
      font-size: 14px;
      font-weight: 600;
      border: 1px solid var(--border);
    }

    .mobile-panel-switches button[aria-expanded="true"],
    .mobile-panel-switches button[aria-pressed="true"] {
      color: var(--accent);
      background: var(--accent-dim);
    }

    .main-area .stage-area {
      grid-column: 1;
      grid-row: 2;
    }

    .main-area .timeline-area {
      grid-column: 1;
      grid-row: 3;
      border-top: 1px solid var(--border);
    }

    .main-area .dock-area {
      display: none;
      position: absolute;
      z-index: 30;
      top: var(--toolbar-h);
      right: 0;
      bottom: 0;
      width: min(320px, 100%);
      background: var(--bg-surface);
      border-left: 1px solid var(--border);
      box-shadow: -8px 0 24px rgba(0, 0, 0, 0.3);
    }

    .main-area.mobile-dock-open .dock-area {
      display: flex;
      flex-direction: column;
    }

    .mobile-dock-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-left: 12px;
      flex-shrink: 0;
      border-bottom: 1px solid var(--border);
    }

    .mobile-dock-head button {
      min-width: 60px;
      min-height: 44px;
      color: var(--accent);
    }

    .dock-area :global(.dock) {
      flex: 1;
      min-height: 0;
    }

    .main-area.right .toolbar-area {
      grid-column: 1;
    }
  }
  @media (max-width: 900px) and (orientation: landscape) and (max-height: 560px) {
    .main-area {
      grid-template-rows: var(--toolbar-h) minmax(0, 1fr) !important;
    }

    .main-area .timeline-area {
      position: absolute;
      z-index: 20;
      top: var(--toolbar-h);
      bottom: 0;
      left: 0;
      right: 0;
      background: var(--bg-surface);
    }
  }
</style>
