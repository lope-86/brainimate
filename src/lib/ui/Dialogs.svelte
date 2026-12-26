<script lang="ts">
  import Preferences from './dialogs/Preferences.svelte';
  import Shortcuts from './dialogs/Shortcuts.svelte';
  import About from './dialogs/About.svelte';
  import Confirm from './dialogs/Confirm.svelte';
  import ConvertSymbol from './dialogs/ConvertSymbol.svelte';
  import Welcome from './dialogs/Welcome.svelte';
  import NewDoc from './dialogs/NewDoc.svelte';
  import DocSettings from './dialogs/DocSettings.svelte';
  import ImageAnimation from './dialogs/ImageAnimation.svelte';
  import Interpolation from './dialogs/Interpolation.svelte';
  import Recovery from './dialogs/Recovery.svelte';
  import Dialog from './Dialog.svelte';
  import Export from './dialogs/Export.svelte';
  import CommandPalette from './CommandPalette.svelte';
  import GettingStarted from './dialogs/GettingStarted.svelte';
  import { dialog } from '$lib/stores/app';

  function close() {
    dialog.set(null);
  }
</script>

{#if $dialog}
  {#key $dialog}
    {#if $dialog.kind === 'preferences'}
      <Preferences category={$dialog.category} onclose={close} />
    {:else if $dialog.kind === 'shortcuts'}
      <Shortcuts onclose={close} />
    {:else if $dialog.kind === 'palette'}
      <CommandPalette onclose={close} />
    {:else if $dialog.kind === 'getting-started'}
      <GettingStarted onclose={close} />
    {:else if $dialog.kind === 'about'}
      <About onclose={close} />
    {:else if $dialog.kind === 'confirm'}
      <Confirm
        title={$dialog.title}
        message={$dialog.message}
        confirm={$dialog.confirm}
        danger={$dialog.danger}
        onconfirm={$dialog.onconfirm}
        onclose={close} />
    {:else if $dialog.kind === 'symbol'}
      <ConvertSymbol onclose={close} />
    {:else if $dialog.kind === 'welcome'}
      <Welcome onclose={close} />
    {:else if $dialog.kind === 'new-doc'}
      <NewDoc onclose={close} />
    {:else if $dialog.kind === 'doc-settings'}
      <DocSettings onclose={close} />
    {:else if $dialog.kind === 'image-animation'}
      <ImageAnimation onclose={close} />
    {:else if $dialog.kind === 'interpolation'}
      <Interpolation layerId={$dialog.layerId} onclose={close} />
    {:else if $dialog.kind === 'pro-studio'}
      {#await import('./dialogs/ProStudio.svelte')}
        <Dialog title="Opening Pro Mode" onclose={close}><p role="status">Loading local Pro tools…</p></Dialog>
      {:then loaded}<loaded.default onclose={close}/>{:catch}<Dialog title="Pro Mode could not open" onclose={close}><p role="alert">Pro tools could not load. Your project is retained.</p></Dialog>{/await}
    {:else if $dialog.kind === 'director-studio'}
      {#await import('./dialogs/DirectorStudio.svelte')}
        <Dialog title="Opening Director Mode" onclose={close}><p role="status">Loading local camera tools…</p></Dialog>
      {:then loaded}<loaded.default onclose={close}/>{:catch}<Dialog title="Director Mode could not open" onclose={close}><p role="alert">Camera tools could not load. Your project is retained.</p></Dialog>{/await}
    {:else if $dialog.kind === 'automation-studio'}
      {#await import('./dialogs/AutomationStudio.svelte')}
        <Dialog title="Opening Automation studio" onclose={close}><p role="status">Loading local automation tools…</p></Dialog>
      {:then loaded}<loaded.default onclose={close}/>{:catch}<Dialog title="Automation studio could not open" onclose={close}><p role="alert">Automation tools could not load. Your project is retained.</p></Dialog>{/await}
    {:else if $dialog.kind === 'episode-studio'}
      {#await import('./dialogs/EpisodeStudio.svelte')}
        <Dialog title="Opening Episode studio" onclose={close}><p role="status">Loading local scene and audio tools…</p></Dialog>
      {:then loaded}<loaded.default onclose={close}/>{:catch}<Dialog title="Episode studio could not open" onclose={close}><p role="alert">Episode tools could not load. Your project is retained.</p></Dialog>{/await}
    {:else if $dialog.kind === 'drawing-studio'}
      {#await import('./dialogs/DrawingStudio.svelte')}<Dialog title="Opening drawn animation studio" onclose={close}><p>Loading local drawing tools…</p></Dialog>{:then loaded}<loaded.default onclose={close}/>{:catch}<Dialog title="Drawing studio unavailable" onclose={close}><p role="alert">Your project is retained. Close and retry.</p></Dialog>{/await}
    {:else if $dialog.kind === 'rig-library'}
      {#await import('./dialogs/RigLibrary.svelte')}<Dialog title="Opening rig library" onclose={close}><p>Loading local rig assets…</p></Dialog>{:then loaded}<loaded.default onclose={close}/>{:catch}<Dialog title="Rig library unavailable" onclose={close}><p role="alert">Your project is retained. Close and retry.</p></Dialog>{/await}
    {:else if $dialog.kind === 'character-preparation'}
      {#await import('./dialogs/CharacterPreparation.svelte')}<Dialog title="Opening character preparation" onclose={close}><p>Loading local tools…</p></Dialog>{:then loaded}<loaded.default onclose={close}/>{:catch}<Dialog title="Character preparation unavailable" onclose={close}><p role="alert">Your current project is retained. Close and try again.</p></Dialog>{/await}
    {:else if $dialog.kind === 'character-studio'}
      {#await import('./dialogs/CharacterStudio.svelte')}
        <Dialog title="Opening Character studio" onclose={close}><p role="status">Loading the local character tools…</p></Dialog>
      {:then loaded}
        <loaded.default onclose={close} />
      {:catch}
        <Dialog title="Character studio could not open" onclose={close}><p role="alert">The character tools could not load. Your project is retained; close and try again.</p></Dialog>
      {/await}
    {:else if $dialog.kind === 'app-setup'}
      {#await import('./dialogs/AppSetup.svelte')}<Dialog title="Opening app setup" onclose={close}><p>Loading installation guidance…</p></Dialog>{:then loaded}<loaded.default onclose={close}/>{:catch}<Dialog title="App setup unavailable" onclose={close}><p role="alert">Your project remains open. Try again when online.</p></Dialog>{/await}
    {:else if $dialog.kind === 'recovery'}
      <Recovery onclose={close} />
    {:else if $dialog.kind === 'export'}
      <Export onclose={close} />
    {/if}
  {/key}
{/if}
