<script lang="ts">
	import { Separator } from '#lib/components/ui/separator/index.js';
	import { Trigger } from '#lib/components/ui/sidebar/index.ts';
	import SearchIcon from '@lucide/svelte/icons/search';
	import FileTextIcon from '@lucide/svelte/icons/file-text';

	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { PlusCircle } from '@lucide/svelte';
	import { tagsStore } from '#lib/modules/tags/tag-store.svelte.ts';
	import Badge from '#lib/components/ui/badge/badge.svelte';
	import { docsStore } from '#lib/modules/docs/doc-store.svelte.ts';
	import { type DocPreview } from '#lib/modules/docs/doc-types.ts';
	import { toast } from 'svelte-sonner';
	import { untrack } from 'svelte';
	import { useWindowSize } from '#lib/hooks/window-size.svelte.ts';

	let searchQuery = $state('');
	let activeTagId: string | null = $state(null);
	let isLoading = $state(true);
	let docs: DocPreview[] = $state([]);

	$effect(() => {
		if (!docsStore.isDocPreviewsLoaded) docsStore.loadDocsPreviews();
	});

	async function loadDocs(tagId: string | null) {
		isLoading = true;
		if (!tagId) {
			const data = await docsStore.getDocsPreviews();
			isLoading = false;
			if (data instanceof Error) {
				toast.error(data.message);
				return;
			}
			docs = data;
			return;
		}
		const data = await docsStore.getDocsPreviewsForTag(tagId);
		isLoading = false;
		if (data instanceof Error) {
			toast.error(data.message);
			return;
		}
		docs = data;
		return;
	}

	$effect(() => {
		const id = activeTagId;
		untrack(() => loadDocs(id));
	});

	let filteredDocs = $derived(
		docs.filter((doc) => (doc.title ?? '').toLowerCase().includes(searchQuery.toLowerCase()))
	);

	function formatDate(dateStr: string) {
		return new Date(dateStr).toLocaleString(undefined, {
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		});
	}
	const windowSize = useWindowSize();
</script>

<header
	class="fixed z-10 flex w-full bg-background {windowSize.isMobile
		? 'h-12'
		: 'h-14'} shrink-0 items-center gap-2 border-b px-4"
>
	<Trigger class="-ml-1" />
	<Separator orientation="vertical" class="mr-2 {windowSize.isMobile ? 'h-12' : 'h-14'}" />
	<span class="text-sm font-medium">Dashboard</span>
</header>

<svelte:head>
	<title>DashBorad</title>
</svelte:head>
<div class={windowSize.isMobile ? 'h-12' : 'h-14'}></div>
<div class="flex flex-col gap-6 p-4">
	<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
		<div class="relative w-full sm:max-w-xs">
			<SearchIcon class="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
			<Input placeholder="Search documents..." class="pl-8" bind:value={searchQuery} />
		</div>
		<Button href="/documents/new" class="mt-2">
			<PlusCircle class="size-4" />
			New Document
		</Button>
	</div>

	{#if tagsStore.tags.length > 0}
		<div class="flex flex-wrap gap-2">
			<Badge
				variant={activeTagId === null ? 'default' : 'outline'}
				class="cursor-pointer"
				onclick={() => (activeTagId = null)}
			>
				All
			</Badge>
			{#each tagsStore.tags as tag (tag.id)}
				<Badge
					variant={activeTagId === tag.id ? 'default' : 'outline'}
					class="cursor-pointer"
					onclick={() => (activeTagId = tag.id)}
				>
					{tag.name}
				</Badge>
			{/each}
		</div>
	{/if}

	{#if isLoading}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each Array.from({ length: 6 })}
				<Skeleton class="h-32 w-full rounded-xl" />
			{/each}
		</div>
	{:else if filteredDocs.length === 0}
		<Card.Root class="items-center justify-center gap-2 border-dashed p-12 text-center">
			<FileTextIcon class="size-8 text-muted-foreground" />
			<p class="font-medium">No documents yet</p>
			<p class="text-sm text-muted-foreground">Create your first document to get started.</p>
			<Button href="/documents/new" class="mt-2">
				<PlusCircle class="size-4" />
				New Document
			</Button>
		</Card.Root>
	{:else}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each filteredDocs as doc (doc.id)}
				<Card.Root class="gap-3">
					<Card.Header>
						<Card.Title class="truncate text-base">
							<a href={`/documents/${doc.id}`} class="hover:underline">
								{doc.title ?? 'Untitled'}
							</a>
						</Card.Title>
						<Card.Description>{formatDate(doc.updatedAt)}</Card.Description>
					</Card.Header>
					<Card.Content>
						<p class="line-clamp-2 text-sm text-muted-foreground">{doc.preview ?? ''}</p>
					</Card.Content>
				</Card.Root>
			{/each}
		</div>
	{/if}
</div>
