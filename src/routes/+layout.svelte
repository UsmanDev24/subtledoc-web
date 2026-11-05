<script lang="ts">
	import './layout.css';
	import { ModeWatcher } from 'mode-watcher';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import { onMount } from 'svelte';
	import { authClient } from '#lib/modules/auth/auth-client.js';
	import {
		authState,
		initSessionHint,
		updateSessionHint
	} from '#lib/modules/auth/auth-state.svelte.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	onMount(() => {
		initSessionHint();
		const session = authClient.useSession();
		const unsubscribe = session.subscribe((value) => {
			authState.sessionStore = value;
			if (value.data?.user.name) {
				updateSessionHint(true);
			} else if (!value.isPending) {
				updateSessionHint(false);
			}
		});
		return unsubscribe; // cleans up on component destroy
	});
	let { children } = $props();
</script>

<ModeWatcher />
<Toaster richColors position="top-right" />
<Tooltip.Provider>
	{@render children?.()}
</Tooltip.Provider>
