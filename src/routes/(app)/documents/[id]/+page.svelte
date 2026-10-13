<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	
	import HistoryIcon from '@lucide/svelte/icons/history';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import XIcon from '@lucide/svelte/icons/x';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import FileTextIcon from '@lucide/svelte/icons/file-text';
	import GitCompareIcon from '@lucide/svelte/icons/git-compare';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Accordion from '$lib/components/ui/accordion/index.js';
	import { docsStore } from '$lib/modules/docs/doc-store.svelte';
	import type { DocComplete, DocSnap, DocSnapPreview } from '$lib/modules/docs/doc-types';
	import { toast } from 'svelte-sonner';
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';

	const docId = page.params.id;

	let doc: DocComplete | null = $state(null);
	let isLoadingDoc = $state(true);
	let loadError = $state(false);
	let isDeleting = $state(false);

	let snaps: DocSnapPreview[] = $state([]);
	let isLoadingSnaps = $state(true);

	let selectedSnap: DocSnap | null = $state(null);
	let isLoadingSnapDetail = $state(false);
	let snapOverlayOpen = $state(false);

	let createBackup = $state(true);
	let isRestoring = $state(false);
	let isConfirmingRestore = $state(false);

	// Controlled accordion state to preserve open state across modal closes
	let accordionValue = $state('snapshots');

	// View mode for the snapshot modal: 'diff' | 'raw'
	let viewMode = $state('raw');
	let diffContent = ""; // Later this will be implemeted using $derived.by

	async function loadDoc(silent = false, docId: string) {
		if (!silent) isLoadingDoc = true;
		loadError = false;
		const res = await docsStore.getDoc(docId);
		if (res instanceof Error) {
			loadError = true;
			toast.error(res.message);
			isLoadingDoc = false;
			return;
		}
		doc = res;
		if (!silent) isLoadingDoc = false;
	}

	async function handleDelete(docId: string) {
		if (!confirm('Are you sure you want to delete this document?')) return;
		isDeleting = true;
		const res = await docsStore.delete(docId);
		if (res instanceof Error) {
			toast.error(res.message);
		} else {
			toast.warning('Doc Deleted');
			goto(resolve("/dashboard"));
		}
		isDeleting = false;
	}

	async function loadSnaps(silent = false, docId: string) {
		if (!silent) isLoadingSnaps = true;
		const res = await docsStore.getDocSnaps(docId);
		if (res instanceof Error) {
			toast.error(res.message);
		} else {
			snaps = res;
		}
		if (!silent) isLoadingSnaps = false;
	}

	async function openSnap(snap: DocSnapPreview) {
		snapOverlayOpen = true;
		selectedSnap = null;
		isLoadingSnapDetail = true;
		//viewMode = 'diff';
		isConfirmingRestore = false;
		const res = await docsStore.getSnap(snap.docId, snap.id);
		if (res instanceof Error) {
			toast.error(res.message);
		} else {
			selectedSnap = res;
		}
		isLoadingSnapDetail = false;
	}

	async function handleRestore() {
		if (!selectedSnap || !docId) return;

		if (!isConfirmingRestore) {
			isConfirmingRestore = true;
			//viewMode = 'diff';
			return;
		}

		isRestoring = true;
		
			const res = await docsStore.restoreSnap(docId, selectedSnap.id, createBackup )
      if (res instanceof Error) {
        toast.error(res.message)
      }
			snapOverlayOpen = false;
			isConfirmingRestore = false;
			// Perform silent reload to preserve accordion state & scroll position
			await Promise.all([loadDoc(true, docId), loadSnaps(true,  docId)]);
			isRestoring = false;
		
	}

	$effect(() => {
		if (docId) {
			untrack(() => {
				loadDoc(false, docId);
				loadSnaps(false, docId);
			});
		}
	});

	function formatDate(dateStr: string) {
		return new Date(dateStr).toLocaleString(undefined, {
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		});
	}
</script>

<svelte:head>
	<title>{doc?.title ?? 'Document'}</title>
</svelte:head>

<!-- Top Fixed Header -->
<header
	class="sticky top-0 z-30 flex h-14 w-full shrink-0 items-center justify-between border-b bg-background px-3 sm:px-4"
>
	<div class="flex min-w-0 items-center gap-2">
		<Sidebar.Trigger class="-ml-1 shrink-0" />
		<Separator orientation="vertical" class="mr-2 h-14!" />
		<h1 class="truncate text-sm font-medium">
			{doc?.title ?? 'Document'}
		</h1>
	</div>

	<div class="flex shrink-0 items-center gap-2">
		{#if doc}
			<Button
				variant="outline"
				size="sm"
				class="gap-1.5 text-destructive hover:text-destructive"
				onclick={(e) => {
          e.stopImmediatePropagation()
          if (docId)
          handleDelete(docId)
        }}
				disabled={isDeleting}
			>
				<Trash2Icon class="size-4" />
				{isDeleting ? 'Deleting...' : 'Delete'}
			</Button>
			<Button href={`/documents/${doc.id}/edit`} size="sm" class="gap-1.5">
				<PencilIcon class="size-4" />
				Edit
			</Button>
		{/if}
	</div>
</header>

<!-- Main Page Content -->
<div class="p-3 sm:p-6">
	{#if isLoadingDoc}
		<div class="mx-auto flex w-full max-w-3xl flex-col gap-4">
			<Skeleton class="h-9 w-1/2" />
			<Skeleton class="h-64 w-full" />
		</div>
	{:else if loadError || !doc}
		<p class="text-sm text-muted-foreground">Couldn't load this document.</p>
	{:else}
		<div class="mx-auto flex w-full max-w-3xl flex-col gap-4 sm:gap-6">
			<div class="min-w-0 space-y-1.5 sm:space-y-2">
				<h1 class="truncate text-xl font-semibold tracking-tight sm:text-2xl">
					{doc.title ?? 'Untitled'}
				</h1>
				{#if doc.tags?.length}
					<div class="flex flex-wrap gap-1.5">
						{#each doc.tags as tag (tag.id)}
							<Badge variant="secondary">{tag.name}</Badge>
						{/each}
					</div>
				{/if}
			</div>

			<Card.Root>
				<Card.Content
					class="prose prose-sm max-w-none px-3 pt-4 sm:prose-base sm:px-6 sm:pt-6 dark:prose-invert"
				>
					{@html doc.content}
				</Card.Content>
			</Card.Root>

			<!-- Snapshot History inside Controlled Accordion -->
			<Accordion.Root type="single" bind:value={accordionValue} class="w-full">
				<Accordion.Item value="snapshots" class="rounded-lg border px-3 sm:px-4">
					<Accordion.Trigger class="py-2.5 hover:no-underline sm:py-3">
						<div class="flex items-center gap-2">
							<HistoryIcon class="size-4 shrink-0 text-muted-foreground" />
							<span class="text-xs font-medium sm:text-sm">Snapshot history</span>
							{#if snaps.length > 0}
								<Badge variant="secondary" class="ml-1 px-1.5 py-0 text-[11px] sm:text-xs"
									>{snaps.length}</Badge
								>
							{/if}
						</div>
					</Accordion.Trigger>

					<Accordion.Content class="pt-1 pb-3 sm:pb-4">
						{#if isLoadingSnaps}
							<div class="space-y-2">
								<Skeleton class="h-10 w-full" />
								<Skeleton class="h-10 w-full" />
							</div>
						{:else if snaps.length === 0}
							<p class="text-xs text-muted-foreground sm:text-sm">
								No snapshots yet — check "Save a snapshot" while editing to create one.
							</p>
						{:else}
							<div class="flex flex-col gap-1.5 sm:gap-2">
								{#each snaps as snap (snap.id)}
									<button
										type="button"
										onclick={() => openSnap(snap)}
										class="flex flex-col gap-0.5 rounded-md border p-2.5 text-left transition-colors hover:bg-muted/50 sm:p-3"
									>
										<span class="text-[11px] text-muted-foreground sm:text-xs"
											>{formatDate(snap.createdAt)}</span
										>
										<span class="truncate text-xs sm:text-sm">
											{snap.remark || snap.preview || 'Snapshot'}
										</span>
									</button>
								{/each}
							</div>
						{/if}
					</Accordion.Content>
				</Accordion.Item>
			</Accordion.Root>
		</div>
	{/if}
</div>

<!-- Accessible Modal Snapshot Overlay -->
{#if snapOverlayOpen}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6"
		role="dialog"
		aria-modal="true"
		aria-labelledby="snap-modal-title"
		onkeydown={(e) => {
			if (e.key === 'Escape') snapOverlayOpen = false;
		}}
		tabindex="0"
	>
		<!-- Interactive Backdrop Button -->
		<button
			type="button"
			class="fixed inset-0 h-full w-full cursor-default border-0 bg-background/80 p-0 backdrop-blur-sm"
			onclick={() => (snapOverlayOpen = false)}
			aria-label="Close snapshot modal"
			tabindex="-1"
		></button>

		<!-- Modal Content Card -->
		<div
			class="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-2xl sm:max-h-[85vh]"
		>
			<!-- Modal Header -->
			<div
				class="flex flex-col justify-between gap-2.5 border-b bg-muted/30 p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4 sm:px-6"
			>
				<div class="flex min-w-0 flex-1 items-center justify-between">
					<div class="min-w-0">
						<h2 id="snap-modal-title" class="truncate text-xs font-semibold sm:text-base">
							{selectedSnap ? formatDate(selectedSnap.createdAt) : 'Loading snapshot...'}
						</h2>
						{#if selectedSnap?.remark}
							<p class="truncate text-[11px] text-muted-foreground sm:text-xs">
								{selectedSnap.remark}
							</p>
						{/if}
					</div>
					<Button
						variant="ghost"
						size="icon"
						class="ml-2 size-7 shrink-0 sm:hidden"
						onclick={() => (snapOverlayOpen = false)}
					>
						<XIcon class="size-4" />
						<span class="sr-only">Close</span>
					</Button>
				</div>

				<div class="flex flex-wrap items-center justify-between gap-2 sm:justify-end sm:gap-3">
					<!-- View Mode Toggle -->
					<div class="flex items-center rounded-lg border bg-background p-0.5">
							<button
							type="button"
							class="flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium transition-colors sm:px-2.5 sm:py-1 {viewMode ===
							'diff'
								? 'bg-primary text-primary-foreground'
								: 'text-muted-foreground hover:text-foreground'}"
							onclick={() => (viewMode = 'diff')}
						>
							<GitCompareIcon class="size-3.5" />
							<span>Diff</span>
						</button>
						<button
							type="button"
							class="flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium transition-colors sm:px-2.5 sm:py-1 {viewMode ===
							'raw'
								? 'bg-primary text-primary-foreground'
								: 'text-muted-foreground hover:text-foreground'}"
							onclick={() => (viewMode = 'raw')}
						>
							<FileTextIcon class="size-3.5" />
							<span>Snapshot</span>
						</button>
					</div>

					<!-- Backup Toggle -->
					<label
						class="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground select-none"
					>
						<input
							type="checkbox"
							bind:checked={createBackup}
							class="size-3.5 cursor-pointer rounded border-input accent-primary sm:size-4"
						/>
						<span class="truncate text-[11px] sm:text-xs">Backup</span>
					</label>

					<!-- Restore Button -->
					<Button
						size="sm"
						variant={isConfirmingRestore ? 'destructive' : 'default'}
						disabled={isLoadingSnapDetail || isRestoring || !selectedSnap}
						onclick={handleRestore}
						class="h-8 gap-1 px-2.5 text-xs transition-all sm:gap-1.5 sm:px-3"
					>
						<RotateCcwIcon class="size-3.5 sm:size-4" />
						{#if isRestoring}
							Restoring...
						{:else if isConfirmingRestore}
							Confirm
						{:else}
							Restore
						{/if}
					</Button>

					<!-- Desktop Close Button -->
					<Button
						variant="ghost"
						size="icon"
						class="hidden size-8 sm:inline-flex"
						onclick={() => (snapOverlayOpen = false)}
					>
						<XIcon class="size-4" />
						<span class="sr-only">Close</span>
					</Button>
				</div>
			</div>

			<!-- Diff Legend Banner -->
			{#if viewMode === 'diff' && selectedSnap && !isLoadingSnapDetail}
				<div
					class="flex flex-wrap items-center gap-x-3 gap-y-1 border-b bg-muted/10 px-3 py-2 text-[11px] sm:px-6 sm:text-xs"
				>
					{#if isConfirmingRestore}
						<span class="w-full font-semibold text-destructive sm:w-auto">Previewing restore:</span>
						<span
							class="flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400"
						>
							<span class="inline-block size-2 shrink-0 rounded-full bg-emerald-500"></span> Will add
						</span>
						<span class="flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400">
							<span class="inline-block size-2 shrink-0 rounded-full bg-rose-500"></span> Will delete
						</span>
					{:else}
						<span class="w-full font-medium text-muted-foreground sm:w-auto"
							>Changes since snapshot:</span
						>
						<span
							class="flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400"
						>
							<span class="inline-block size-2 shrink-0 rounded-full bg-emerald-500"></span> Added in
							current
						</span>
						<span class="flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400">
							<span class="inline-block size-2 shrink-0 rounded-full bg-rose-500"></span> Removed from
							snapshot
						</span>
					{/if}
				</div>
			{/if}

			<!-- Modal Body -->
			<div class="flex-1 overflow-y-auto p-3 sm:p-6">
				{#if isLoadingSnapDetail}
					<div class="space-y-3">
						<Skeleton class="h-6 w-1/3" />
						<Skeleton class="h-4 w-full" />
						<Skeleton class="h-4 w-5/6" />
					</div>
				{:else if selectedSnap}
					<Card.Root class="border-0 shadow-none">
						<Card.Content
							class="diff-container prose prose-sm max-w-none p-1 sm:prose-base sm:p-2 dark:prose-invert"
						>	
							{#if viewMode === 'diff'}
								{@html diffContent}
							{:else}
								{@html selectedSnap.content}
							{/if}
						</Card.Content>
					</Card.Root>
				{/if}
			</div>
		</div>
	</div>
{/if}

<style>
	/* Diff styling for HTML tags inserted by @ali-tas/htmldiff-js */
	:global(.diff-container ins) {
		background-color: rgba(34, 197, 94, 0.2);
		color: inherit;
		text-decoration: none;
		padding: 0.125rem 0.25rem;
		border-radius: 0.2rem;
		border-bottom: 2px solid rgb(34, 197, 94);
	}

	:global(.diff-container del) {
		background-color: rgba(239, 68, 68, 0.2);
		color: inherit;
		text-decoration: line-through;
		padding: 0.125rem 0.25rem;
		border-radius: 0.2rem;
		opacity: 0.8;
	}
</style>
