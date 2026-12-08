<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import AppSidebar from '#lib/components/app-sidebar.svelte';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { sessionState } from '#lib/modules/auth/auth-state.svelte.js';
	import { tagsStore } from '#lib/modules/tags/tag-store.svelte.js';
	import { untrack } from 'svelte';
	import KeySetup from '#lib/modules/crypto/components/key-setup.svelte';
	import LoadingScreen from '#lib/components/loading-screen.svelte';
  
	let { children } = $props();

	const isAuthenticated = $derived(sessionState.isAuthenticated);
	const user = $derived(sessionState.authStore?.data?.user);


	$effect(() => {
		if (!isAuthenticated && !sessionState.exists) {
			goto(resolve('/(public)'));
		} else if (isAuthenticated && !tagsStore.isLoaded) {
			untrack(() => tagsStore.load());
		}
	});
</script>

{#if !isAuthenticated}
	<LoadingScreen/>
{:else if !sessionState.keysReady}
	<KeySetup/>
{:else}
	<Sidebar.Provider>
		<AppSidebar {user} />
		<Sidebar.Inset>
			<main class="">
				{@render children?.()}
			</main>
		</Sidebar.Inset>
	</Sidebar.Provider>
{/if}