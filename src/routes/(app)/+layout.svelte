<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import AppSidebar from '$lib/components/app-sidebar.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import { authState, sessionHintState } from '$lib/modules/auth/auth-state.svelte';
	import { Loader } from 'lucide-svelte';

	let { children } = $props();
	
  const isAuthenticated = $derived(!!authState.sessionStore?.data?.user?.id);
  const user = $derived(authState.sessionStore?.data?.user)
	$effect(() => {
		if (!isAuthenticated && !sessionHintState.exists) {
			goto(resolve('/'));
		}
	});
</script>
{#if !isAuthenticated} 
  <div class=" flex flex-col h-dvh justify-center items-center">
    <Loader class="animate-spin h-8"></Loader>
  </div>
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