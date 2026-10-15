<script lang="ts">
	import 'prosekit/basic/style.css';
	import 'prosekit/basic/typography.css';
	import { createEditor } from 'prosekit/core';
	import { ProseKit, useDocChange } from 'prosekit/svelte';
	import { defineExtension } from '$lib/modules/prosekit/extensions-main';
	import { defineExtension as defineDiffExtension } from '$lib/modules/prosekit/extensions-diff';

	import Toolbar from '$lib/modules/prosekit/ui/toolbar.svelte';
	import BlockHandle from '$lib/modules/prosekit/ui/block-handle.svelte';
	import InlineMenu from '$lib/modules/prosekit/ui/inline-menu.svelte';
	import { DropIndicator } from 'prosekit/svelte/drop-indicator';
	import { CommitRecorder, type Commit } from 'prosekit/extensions/commit';

	import { useWindowSize } from '$lib/hooks/window-size.svelte';
	import { docsStore } from '../doc-store.svelte';
	import { authState } from '$lib/modules/auth/auth-state.svelte';
	import type { DocInput, DocUpdateInput } from '../doc-types';

	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Trash, Save, X, Ellipsis, Camera, LoaderCircle, Diff } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { toast } from 'svelte-sonner';
	import { untrack } from 'svelte';

	interface Props {
		documentId?: string;
		initialTitle?: string;
		initialContent?: string;
	}

	const emptyDoc = JSON.stringify({
		type: 'doc',
		content: [{ type: 'paragraph', attrs: { textAlign: 'left' } }]
	});

	let { documentId = undefined, initialTitle = '', initialContent = emptyDoc }: Props = $props();

	const isEditing = $derived(documentId !== undefined);
	const user = $derived(authState.sessionStore?.data?.user);
	const windowSize = useWindowSize();

	// ───────────── ProseKit ─────────────
	const commitRecorder = new CommitRecorder();
	const editor = createEditor({
		extension: defineExtension(commitRecorder),
		defaultContent: JSON.parse(initialContent)
	});

	// The saved document, captured once (before any edit).
	const baseDoc = editor.state.doc;
	const baseDocJSON = editor.getDocJSON() as Commit['parent'];

	// ───────────── Diff state ─────────────
	let showDiff = $state(false);
	let hasChanges = $state(false);
	let commit: Commit | null = $state(null);

	// `commitRecorder.commit()` only returns the changes since its previous call and then
	// moves its baseline to the current doc. So we never hand its result to the viewer
	// directly. Instead we fold every result into one cumulative commit whose `parent` is
	// always the saved doc. Steps are sequential, so concatenating them is valid.
	// This function must be the only caller of `commitRecorder.commit()`.
	let allSteps: Commit['steps'] = [];
	let currentDoc: Commit['doc'] = baseDocJSON;

	function collect() {
		const delta = commitRecorder.commit(); // null when nothing changed since the last call
		if (delta) {
			allSteps = [...allSteps, ...delta.steps];
			currentDoc = delta.doc;
		}
		commit =
			hasChanges && allSteps.length > 0
				? { parent: baseDocJSON, doc: currentDoc, steps: allSteps }
				: null;
	}

	useDocChange(
		() => {
			hasChanges = !editor.state.doc.eq(baseDoc);
			// The recorder keeps accumulating between calls, so we only need to
			// collect while the diff is visible.
			if (showDiff) collect();
		},
		{ editor }
	);

	// Collect once when the diff opens
	$effect(() => {
		if (showDiff) untrack(collect);
	});

	// Only build the read-only diff editor while it's visible
	const diffEditor = $derived(
		showDiff && commit ? createEditor({ extension: defineDiffExtension(commit) }) : null
	);

	// ───────────── Form state ─────────────
	let title = $derived(initialTitle);
	let remark = $state('');
	let createBackup = $state(true);
	let saveDialogOpen = $state(false);
	let isSaving = $state(false);
	let isDeleting = $state(false);

	const remarkRequired = $derived(createBackup);
	const canConfirm = $derived(!isSaving && (!remarkRequired || remark.trim().length > 0));

	const toolbarClass =
		'flex flex-nowrap items-center gap-1 overflow-x-auto p-1 [-ms-overflow-style:none] [scrollbar-width:thin] [&::-webkit-scrollbar]:hidden';

	// ───────────── Actions ─────────────
	function generatePreview(text: string, maxLength = 160) {
		const plain = text.replace(/\s+/g, ' ').trim();
		return plain.length > maxLength ? plain.slice(0, maxLength).trimEnd() + '…' : plain;
	}

	function handleCancel() {
		if (isEditing) goto(resolve(`/documents/${documentId}`));
		else history.back();
	}

	/** Entry point for the Save button and Ctrl/Cmd+S. */
	function handleSaveClick() {
		if (isSaving) return;
		if (saveDialogOpen) return confirmSave();

		if (!title.trim()) {
			toast.error('Give your document a title first.');
			return;
		}
		if (!user) {
			toast.error('You need to be signed in to save.');
			return;
		}

		// New documents save straight away; edits go through the remark dialog.
		if (isEditing) {
			showDiff = false;
			saveDialogOpen = true;
		} else void persist();
	}

	function confirmSave() {
		if (!canConfirm) return;
		void persist();
	}

	async function persist() {
		if (!user) return;
		isSaving = true;

		const base = {
			title: title.trim(),
			content: JSON.stringify(editor.getDocJSON()),
			preview: generatePreview(editor.view.state.doc.textContent),
			remark: isEditing ? remark.trim() || undefined : undefined,
			authorId: user.id
		};

		const result = isEditing
			? await docsStore.update(createBackup, { id: documentId!, ...base } satisfies DocUpdateInput)
			: await docsStore.create(base satisfies DocInput);

		isSaving = false;

		if (result instanceof Error) {
			toast.error(result.message || "Couldn't save the document. Try again.");
			return; // dialog (if open) stays open so nothing typed is lost
		}

		showDiff = false;
		saveDialogOpen = false;
		toast.success(
			isEditing
				? createBackup
					? 'Document updated and snapshot saved'
					: 'Document updated'
				: 'Document created'
		);
		goto(resolve(`/documents/${result.id}`));
	}

	async function handleDelete() {
		if (!isEditing || isDeleting) return;
		if (!confirm("Delete this document? This can't be undone.")) return;

		isDeleting = true;
		const result = await docsStore.delete(documentId!);
		isDeleting = false;

		if (result instanceof Error) {
			toast.error(result.message || "Couldn't delete the document.");
			return;
		}

		toast.warning('Document deleted');
		goto(resolve('/dashboard'));
	}

	function handleWindowKeydown(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
			e.preventDefault();
			handleSaveClick();
		}
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#snippet optionsMenu()}
	{#if isEditing}
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="ghost" size="icon" class="h-8 w-8">
						<Ellipsis class="h-4 w-4" />
						<span class="sr-only">Document options</span>
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" class="w-44">
				<DropdownMenu.Item
					class="gap-2 text-destructive focus:text-destructive"
					onclick={handleDelete}
					disabled={isDeleting}
				>
					<Trash class="h-4 w-4" />
					{isDeleting ? 'Deleting...' : 'Delete'}
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	{/if}
{/snippet}

{#snippet diffButton()}
	{#if isEditing}
		<Button
			variant={showDiff ? 'secondary' : 'ghost'}
			size={windowSize.isMobile ? 'icon' : 'sm'}
			class="relative h-8 shrink-0 gap-1.5 {windowSize.isMobile ? 'w-8' : ''}"
			onclick={() => (showDiff = !showDiff)}
			aria-pressed={showDiff}
		>
			<Diff class="h-4 w-4" />
			{#if windowSize.isMobile}
				<span class="sr-only">Show changes</span>
			{:else}
				Diff
			{/if}
			{#if hasChanges && !showDiff}
				<span class="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-blue-500"></span>
			{/if}
		</Button>
	{/if}
{/snippet}

{#snippet saveButton()}
	<Button size="sm" class="h-8 gap-1.5" onclick={handleSaveClick} disabled={isSaving}>
		{#if isSaving && !saveDialogOpen}
			<LoaderCircle class="h-4 w-4 animate-spin" />
			Saving...
		{:else}
			<Save class="h-4 w-4" />
			Save
		{/if}
	</Button>
{/snippet}

{#snippet diffBody()}
	{#if !hasChanges}
		<p class="py-10 text-center text-sm text-muted-foreground">No changes yet.</p>
	{:else if diffEditor}
		<div {@attach diffEditor.mount} class="ProseMirror diff-view text-sm outline-none"></div>
	{/if}
{/snippet}

<ProseKit {editor}>
	<!-- Fixed shell: header / toolbar never move, only the editor area scrolls -->
	<div
		class="fixed inset-0 flex h-dvh flex-col overflow-hidden bg-background"
		style="height: calc(100dvh - {windowSize.isMobile ? windowSize.keyboardOffset : 0}px);"
	>
		<!-- Top bar -->
		<header
			class="relative z-50 shrink-0 bg-background {windowSize.isMobile ? 'h-12 border-b' : 'h-14'}"
		>
			{#if windowSize.isMobile}
				<div class="flex h-full items-center gap-1 px-2">
					<Button variant="ghost" size="icon" class="h-8 w-8" onclick={handleCancel}>
						<X class="h-4 w-4" />
						<span class="sr-only">Cancel</span>
					</Button>
					<h1 class="min-w-0 flex-1 truncate px-1 text-sm font-medium text-muted-foreground">
						{isEditing ? 'Editing…' : 'New document'}
					</h1>
					{@render diffButton()}
					{@render optionsMenu()}
					{@render saveButton()}
				</div>
			{:else}
				<div class="mx-auto flex h-full w-full max-w-3xl items-center gap-2 px-4 sm:px-6">
					<input
						type="text"
						bind:value={title}
						placeholder="Untitled document"
						aria-label="Title"
						class="bare-input min-w-0 flex-1 truncate bg-transparent p-0 text-xl font-semibold tracking-tight placeholder:text-muted-foreground/40"
					/>
					{@render diffButton()}
					{@render optionsMenu()}
					<Button variant="ghost" size="sm" class="h-8 shrink-0" onclick={handleCancel}>
						Cancel
					</Button>
					{@render saveButton()}
				</div>
			{/if}
		</header>

		<!-- Desktop toolbar -->
		{#if !windowSize.isMobile}
			<div class="relative z-40 shrink-0 border-b bg-background">
				<div class="mx-auto w-full max-w-3xl px-4 sm:px-6">
					<div class="-mx-1.5">
						<Toolbar className={toolbarClass} />
					</div>
				</div>
			</div>
		{/if}

		<!-- Body: editor + (desktop) diff panel -->
		<div class="flex min-h-0 flex-1">
			<!-- The only scrolling region for the editor. `isolate` keeps the block handle below the header/toolbar. -->
			<div class="relative isolate z-0 min-h-0 flex-1 overflow-y-auto overscroll-contain">
				<main class="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 pt-4 pb-16 sm:px-6">
					{#if windowSize.isMobile}
						<input
							type="text"
							bind:value={title}
							placeholder="Untitled document"
							aria-label="Title"
							class="bare-input mb-4 w-full bg-transparent p-0 text-3xl font-bold tracking-tight placeholder:text-muted-foreground/40"
						/>
					{/if}

					<div class="relative flex-1 cursor-text">
						<div
							{@attach editor.mount}
							class="ProseMirror min-h-[30vh] pl-8 outline-none [&_span[data-mention=tag]]:text-violet-500 [&_span[data-mention=user]]:text-blue-500"
						></div>

						<BlockHandle />
						<DropIndicator class="pointer-events-none z-10 bg-blue-500 transition-all" />
						<InlineMenu />
					</div>
				</main>
			</div>

			<!-- Desktop diff panel -->
			{#if showDiff && !windowSize.isMobile}
				<aside class="flex w-80 shrink-0 flex-col border-l bg-background xl:w-96">
					<div class="flex h-10 shrink-0 items-center justify-between border-b px-4">
						<h2 class="text-sm font-medium">Changes</h2>
						<Button
							variant="ghost"
							size="icon"
							class="h-7 w-7"
							onclick={() => (showDiff = false)}
						>
							<X class="h-4 w-4" />
							<span class="sr-only">Close</span>
						</Button>
					</div>
					<div class="min-h-0 flex-1 overflow-y-auto p-4">
						{@render diffBody()}
					</div>
				</aside>
			{/if}
		</div>

		<!-- Mobile toolbar: normal flex row at the bottom of the shell -->
		{#if windowSize.isMobile && !saveDialogOpen && !showDiff}
			<div class="shrink-0 border-t bg-background">
				<Toolbar className={toolbarClass} />
			</div>
		{/if}
	</div>
</ProseKit>

<!-- Mobile diff popup -->
{#if windowSize.isMobile}
	<Dialog.Root bind:open={showDiff}>
		<Dialog.Content class="flex max-h-[80dvh] flex-col gap-3">
			<Dialog.Header>
				<Dialog.Title>Changes</Dialog.Title>
				<Dialog.Description>Compared to the saved version.</Dialog.Description>
			</Dialog.Header>
			<div class="min-h-0 flex-1 overflow-y-auto">
				{@render diffBody()}
			</div>
		</Dialog.Content>
	</Dialog.Root>
{/if}

<!-- Save dialog (edits only) -->
<Dialog.Root bind:open={saveDialogOpen}>
	<Dialog.Content class="sm:max-w-md">
		<form
			class="flex flex-col gap-5"
			onsubmit={(e) => {
				e.preventDefault();
				confirmSave();
			}}
		>
			<Dialog.Header>
				<Dialog.Title>Save changes</Dialog.Title>
				<Dialog.Description>Describe what changed in this revision.</Dialog.Description>
			</Dialog.Header>

			<div class="space-y-2">
				<Label for="remark" class="flex items-center gap-1.5">
					Remark
					<span class="text-xs font-normal text-muted-foreground">
						{remarkRequired ? '(required)' : '(optional)'}
					</span>
				</Label>
				<Input
					id="remark"
					bind:value={remark}
					placeholder="e.g. Updated section 2, fixed typos…"
					autocomplete="off"
					class="text-base md:text-sm"
				/>
			</div>

			<label
				class="flex cursor-pointer items-center justify-between gap-3 rounded-md border p-3 select-none"
			>
				<span class="flex items-center gap-2.5">
					<Camera class="h-4 w-4" />
					<span class="flex flex-col">
						<span class="text-sm font-medium">Save a snapshot</span>
						<span class="hidden text-sm text-muted-foreground lg:inline">
							Keeps this version in the history.
						</span>
					</span>
				</span>
				<Switch bind:checked={createBackup} />
			</label>

			<Dialog.Footer class="gap-2 sm:gap-0">
				<Button
					type="button"
					variant="ghost"
					onclick={() => (saveDialogOpen = false)}
					disabled={isSaving}
				>
					Cancel
				</Button>
				<Button type="submit" class="gap-1.5" disabled={!canConfirm}>
					{#if isSaving}
						<LoaderCircle class="h-4 w-4 animate-spin" />
						Saving...
					{:else}
						<Save class="h-4 w-4" />
						Save
					{/if}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

<style>
	/* Borderless inputs with no focus ring (beats global base styles). */
	.bare-input,
	.bare-input:hover,
	.bare-input:focus,
	.bare-input:focus-visible {
		border: 0;
		outline: none;
		box-shadow: none;
		-webkit-appearance: none;
		appearance: none;
	}

	/* iOS Safari zooms into any editable field under 16px. */
	@media (max-width: 767px) {
		:global(.ProseMirror) {
			font-size: 16px;
		}
	}

	/* Diff highlights. Adjust selectors if your extensions-diff emits different markup. */
	:global(.diff-view ins),
	:global(.diff-view .insertion) {
		background: rgb(34 197 94 / 0.2);
		text-decoration: none;
	}
	:global(.diff-view del),
	:global(.diff-view .deletion) {
		background: rgb(239 68 68 / 0.2);
	}
</style>