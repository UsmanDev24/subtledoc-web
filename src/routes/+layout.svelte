<script lang="ts">
	import './layout.css';
	import { ModeWatcher } from 'mode-watcher';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import { onMount } from 'svelte';

	import { initLocalSessionState, sessionSubscribe } from '#lib/modules/auth/auth-state.svelte.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	onMount(async () => {
		await initLocalSessionState();
		sessionSubscribe();
	});
	let { children } = $props();
</script>

<ModeWatcher />
<Toaster richColors position="top-right" />
<Tooltip.Provider>
	{@render children?.()}
</Tooltip.Provider>
