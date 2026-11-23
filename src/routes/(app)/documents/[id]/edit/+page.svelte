<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import DocForm from '#lib/modules/docs/components/doc-form.svelte';
	import { docsStore } from '#lib/modules/docs/doc-store.svelte.js';
	import { type DocComplete } from '#lib/modules/docs/doc-types.js';
	import { resolve } from '$app/paths';
	import { toast } from 'svelte-sonner';
	import { untrack } from 'svelte';

	const docId = $derived(page.params.id);

	let doc: DocComplete | null = $state(null);

	let isLoading = $state(true);
	async function loadDoc(docId: string) {
		const data = await docsStore.getDoc(docId);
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
	<title>Editing: {doc?.title}</title>
</svelte:head>
{#if isLoading}
	<p>Loding....</p>
{:else if doc}
	<DocForm
		documentId={doc.id}
		initialTitle={doc.title}
		initialContent={doc.content}
		initialTags={doc.tags}
		key={doc.key}
	/>
{:else}
	<p>This Doc Does Not exist</p>
{/if}
