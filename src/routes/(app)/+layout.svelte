<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import AppSidebar from '$lib/components/app-sidebar.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import { authState, sessionHintState } from '$lib/modules/auth/auth-state.svelte';
	import { tagsStore } from '$lib/modules/tags/tag-store.svelte';
	import { Loader } from 'lucide-svelte';
	import { untrack } from 'svelte';

	let { children } = $props();

	const isAuthenticated = $derived(!!authState.sessionStore?.data?.user?.id);
	const user = $derived(authState.sessionStore?.data?.user);

	const routeId = $derived(page.route.id);

	const hideSidebar = $derived(
		routeId === '/(app)/documents/new' || routeId === '/(app)/documents/[id]/edit'
	);

	$effect(() => {
		if (!isAuthenticated && !sessionHintState.exists) {
			goto(resolve('/'));
		} else if (isAuthenticated && !tagsStore.isLoaded) {
			untrack(() => tagsStore.load());
		}
	});
</script>

{#if !isAuthenticated}
	<div class="flex h-dvh w-full items-center justify-center">
		<Loader class="h-8 w-8 animate-spin" />
	</div>
{:else if hideSidebar}
	<main class="flex min-h-dvh flex-1 flex-col gap-4">
		{@render children?.()}
	</main>
{:else}
	<Sidebar.Provider>
		<AppSidebar {user} />
		<Sidebar.Inset>
			<main class="flex flex-1 flex-col gap-4">
				{@render children?.()}
			</main>
		</Sidebar.Inset>
	</Sidebar.Provider>
{/if}
