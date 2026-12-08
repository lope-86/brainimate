<script lang="ts">
  import '../app.css';
  import Toast from '$lib/ui/Toast.svelte';
  import { onMount } from 'svelte';
  import { browser, dev } from '$app/environment';
  import { beforeNavigate } from '$app/navigation';
  import { updated } from '$app/state';
  import {get} from 'svelte/store';
  import {dirty} from '$lib/stores/app';
  import {startPwa} from '$lib/pwa/client';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();

  // after a deploy the old chunks are gone, a full load picks up the new build
  beforeNavigate(({ willUnload, to }) => {
    if (updated.current && !get(dirty) && !willUnload && to?.url) {
      location.href = to.url.href;
    }
  });

  // the dev server rebuilds the worker on every change, it only runs in a real build
  onMount(() => {
    if(browser)return startPwa(dev);
  });
</script>

{@render children()}
<Toast />
