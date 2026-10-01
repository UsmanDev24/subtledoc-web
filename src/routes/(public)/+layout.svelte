<script lang="ts">
	import { onMount } from 'svelte';
	import { authClient } from '$lib/auth-client';

	import { authState, initSessionHint, updateSessionHint} from '$lib/state.svelte';
	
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


	{@render children?.()}

