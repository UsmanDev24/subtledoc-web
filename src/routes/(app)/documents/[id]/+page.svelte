<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	import { docsStore } from '#lib/modules/docs/doc-store.svelte.js';
	import { type DocComplete } from '#lib/modules/docs/doc-types.js';
	import { resolve } from '$app/paths';
	import { toast } from 'svelte-sonner';
	import { untrack } from 'svelte';
	import DocView from '#lib/modules/docs/components/doc-view.svelte';

	const docId = $derived(page.params.id);

	let doc: DocComplete | null = $state(null);

	let isLoading = $state(true);
	async function loadDoc(id: string) {
		isLoading = true;
		const data = await docsStore.getDoc(id);
		if (id !== docId) return; 
		if (data instanceof Error) {
			toast.error(data.message);
			goto(resolve('dashboard'));
			return;
		}
		doc = data;
		isLoading = false;
		return;
	}

	$effect(() => {
		if (!docId) {
			goto(resolve('dashboard'));
			return;
		}
		untrack(() => loadDoc(docId));
	});
</script>

<svelte:head>
	<title>{doc?.title}</title>
</svelte:head>
{#if isLoading}
	<p>Loding....</p>
{:else if doc}
	<DocView documentId={doc.id} title={doc.title} content={doc.content} tags={doc.tags} />
{:else}
	<p>This Doc Does Not exist</p>
{/if}
