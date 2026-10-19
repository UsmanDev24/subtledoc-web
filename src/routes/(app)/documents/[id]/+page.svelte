<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	
	import { docsStore } from '$lib/modules/docs/doc-store.svelte';
	import { type DocComplete } from '$lib/modules/docs/doc-types';
	import { resolve } from '$app/paths';
	import { toast } from 'svelte-sonner';
	import { untrack } from 'svelte';
	import DocView from '$lib/modules/docs/components/doc-view.svelte';

	const docId = $derived(page.params.id);

	let doc: DocComplete | null = $state(null);

	let isLoading = $state(true);
	async function loadDoc(docId: string) {
		const data = await docsStore.getDoc(docId);
		if (data instanceof Error) {
			toast.error(data.message);
			goto(resolve("/dashboard"))
			return;
		}
		doc = data;
		isLoading = false;
		return;
	}

	$effect(() => {
		if (!docId) {
			goto(resolve('/dashboard'));
			return;
		}
		untrack(() => loadDoc(docId))
	})
	
</script>

<svelte:head>
	<title> {doc?.title}</title>
</svelte:head>
{#if isLoading} 
<p>Loding....</p>

{:else if doc}
<DocView
	documentId={doc.id}
	title={doc.title}
	content={doc.content}
	tags={doc.tags}
></DocView>
{:else}
<p> This Doc Does Not exist</p>
{/if}

