<script lang="ts">
	import { goto } from "$app/navigation";
	import { authState } from "$lib/modules/auth/auth-state.svelte";
	import { Loader } from "lucide-svelte";
	import { resolve } from "$app/paths";
  import * as Sidebar from "$lib/components/ui/sidebar/index.js";
  
  import AppSidebar from "$lib/components/app-sidebar.svelte";
	
  const isAuthenticated = $derived(!!authState.sessionStore?.data?.user?.id);
  const user = $derived(authState.sessionStore?.data?.user)
  $effect(() => {
    if (!isAuthenticated) {
      goto(resolve("/"))
    }
  })
	let { children } = $props();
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