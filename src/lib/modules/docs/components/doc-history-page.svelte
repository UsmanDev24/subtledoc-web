<script lang="ts">
	import { untrack } from 'svelte';
	import type { NodeJSON } from 'prosekit/core';
	import type { Schema } from '@prosekit/pm/model';
	import { ArrowLeft, Copy, EllipsisVertical, LoaderCircle, RotateCcw } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { sessionState } from '#lib/modules/auth/auth-state.svelte.js';
	import DocHistoryList, { type PickedSnap } from './doc-history-list.svelte';
	import DocDiffView from './doc-diff-view.svelte';
	import DocSnapshotView from './doc-snapshot-view.svelte';
	import DocTitleDiff from './doc-title-diff.svelte';

	interface Props {
		docId: string;
		/** Schema of the main editor, used to parse the docs. */
		schema: Schema;
		/** The document and title as the page opened it. */
		startDoc: NodeJSON;
		startTitle: string;
		/** The document and title as they are now ("Current version"). */
		currentDoc: NodeJSON;
		currentTitle: string;
		isMobile: boolean;
		/** Back to the editor. */
		onclose: () => void;
		/** Restore changes the document, so without a handler the button is left out. */
		onrestore?: (snap: PickedSnap) => void;
		oncopy: (snap: PickedSnap) => void;
		/** A copy is being created: the item shows a spinner and can't be used again. */
		copying?: boolean;
	}

	let {
		docId,
		schema,
		startDoc,
		startTitle,
		currentDoc,
		currentTitle,
		isMobile,
		onclose,
		onrestore,
		oncopy,
		copying = false
	}: Props = $props();

	// Only the owner edits a document for now, so every version is by the signed-in user.
	const author = $derived(sessionState.authStore?.data?.user?.name ?? '');

	// What is shown: the current version, a snapshot, or nothing ('none': on mobile the list
	// comes first). Desktop starts with the current version, like Google Docs.
	let picked = $state.raw<PickedSnap | 'current' | 'none'>(untrack(() => (isMobile ? 'none' : 'current')));

	// The current version is compared with the document as the page opened it.
	const currentVersion = $derived<PickedSnap>({
		id: 'current',
		name: 'Current version',
		label: 'the current version',
		doc: currentDoc,
		title: currentTitle,
		before: { doc: startDoc, title: startTitle }
	});

	const version = $derived(
		picked === 'none' ? null : picked === 'current' ? currentVersion : picked
	);
</script>

<div class="flex min-h-0 flex-1 print:hidden">
	<!-- The picked version, compared with the one before it -->
	{#if version}
		<div class="flex min-w-0 flex-1 flex-col">
			<div class="flex h-14 shrink-0 items-center gap-2 px-4">
				<Button
					variant="ghost"
					size="icon"
					class="h-9 w-9 shrink-0"
					onclick={isMobile ? () => (picked = 'none') : onclose}
				>
					<ArrowLeft class="h-5 w-5" />
					<span class="sr-only">Back</span>
				</Button>
				<h2 class="min-w-0 truncate text-lg font-medium">{version.name}</h2>

				{#if picked !== 'current'}
					<div class="flex shrink-0 items-center gap-1">
						{#if onrestore && !isMobile}
							<Button class="rounded-full" onclick={() => onrestore?.(version)}>
								Restore this version
							</Button>
						{/if}
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<Button {...props} variant="ghost" size="icon" class="h-9 w-9 shrink-0">
										<EllipsisVertical class="h-4 w-4" />
										<span class="sr-only">Version actions</span>
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="end" class="w-48">
								{#if onrestore && isMobile}
									<DropdownMenu.Item class="gap-2" onclick={() => onrestore?.(version)}>
										<RotateCcw class="h-4 w-4" />
										Restore this version
									</DropdownMenu.Item>
								{/if}
								<!-- Stays open while copying, so the spinner can be seen -->
								<DropdownMenu.Item
									class="gap-2"
									onclick={() => oncopy(version)}
									disabled={copying}
									closeOnSelect={false}
								>
									{#if copying}
										<LoaderCircle class="h-4 w-4 animate-spin" />
										Creating copy…
									{:else}
										<Copy class="h-4 w-4" />
										Create a copy
									{/if}
								</DropdownMenu.Item>
							</DropdownMenu.Content>
						</DropdownMenu.Root>
					</div>
				{/if}
			</div>

			<!-- The title, with what changed in it -->
			<div class="shrink-0 px-3 pb-2">
				<div class="rounded-full bg-muted/30 px-4 py-2">
					<DocTitleDiff {schema} currentTitle={version.title} snapTitle={version.before?.title} />
				</div>
			</div>

			<div class="min-h-0 flex-1 overflow-y-auto overscroll-contain">
				<main class="mx-auto min-h-full w-full max-w-4xl bg-background px-4 pt-4 pb-16 sm:px-6">
					<!-- The oldest snapshot has nothing before it, so there is nothing to compare -->
					{#if version.before}
						<DocDiffView {schema} parent={version.before.doc} doc={version.doc} />
					{:else}
						<DocSnapshotView doc={version.doc} />
					{/if}
				</main>
			</div>
		</div>
	{:else if !isMobile}
		<p class="flex-1 py-10 text-center text-sm text-muted-foreground">Pick a version to see it.</p>
	{/if}

	<!-- Version history list. On mobile it is the first screen. -->
	{#if !isMobile || !version}
		<aside class="flex min-h-0 flex-col bg-muted/30 {isMobile ? 'flex-1' : 'w-80 shrink-0 border-l'}">
			<div class="flex h-14 shrink-0 items-center gap-2 px-4">
				{#if isMobile}
					<Button variant="ghost" size="icon" class="h-9 w-9 shrink-0" onclick={onclose}>
						<ArrowLeft class="h-5 w-5" />
						<span class="sr-only">Back</span>
					</Button>
				{/if}
				<h2 class="text-lg font-medium">Version history</h2>
			</div>

			<div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-4">
				<button
					type="button"
					class="flex w-full flex-col gap-0.5 rounded-xl px-4 py-3 text-left {picked === 'current'
						? 'bg-background shadow-sm'
						: 'hover:bg-accent/60'}"
					onclick={() => (picked = 'current')}
				>
					<span class="text-sm font-semibold">Current version</span>
					<span class="text-xs text-muted-foreground">Changes this session</span>
					{#if author}
						<span class="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
							<span class="h-2 w-2 shrink-0 rounded-full bg-teal-500"></span>
							<span class="truncate">{author}</span>
						</span>
					{/if}
				</button>

				<DocHistoryList
					{docId}
					{author}
					selectedId={version?.id}
					onpick={(snap) => (picked = snap)}
				/>
			</div>
		</aside>
	{/if}
</div>