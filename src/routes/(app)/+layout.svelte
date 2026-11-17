<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import AppSidebar from '#lib/components/app-sidebar.svelte';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { sessionState } from '#lib/modules/auth/auth-state.svelte.js';
	import { tagsStore } from '#lib/modules/tags/tag-store.svelte.js';
	import { untrack } from 'svelte';
	import KeySetup from '#lib/modules/crypto/components/key-setup.svelte';
	import LoadingScreen from '#lib/components/loading-screen.svelte';
  
	let { children } = $props();

	// Set by KeySetup once the accountKey is available.
	let keysReady = $state(false);

	const isAuthenticated = $derived(sessionState.isAuthenticated);
	const user = $derived(sessionState.authStore?.data?.user);

	const routeId = $derived(page.route.id);

	const hideSidebar = $derived(
		routeId === '/(app)/documents/new' || routeId === '/(app)/documents/[id]/edit'
	);

	$effect(() => {
		if (!isAuthenticated && !sessionState.exists) {
			goto(resolve('/'));
		} else if (isAuthenticated && !tagsStore.isLoaded) {
			untrack(() => tagsStore.load());
		}
	});
</script>

{#if !isAuthenticated}
	<LoadingScreen/>
{:else if !keysReady}
	<KeySetup onDone={() => (keysReady = true)} />
{:else if hideSidebar}
	<main class="flex min-h-dvh flex-1 flex-col gap-4">
		{@render children?.()}
	</main>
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