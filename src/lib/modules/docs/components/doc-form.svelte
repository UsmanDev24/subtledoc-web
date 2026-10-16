<script lang="ts">
	import 'prosekit/basic/style.css';
	import 'prosekit/basic/typography.css';
	import { createEditor, defineUpdateHandler, type NodeJSON } from 'prosekit/core';
	import { ProseKit, useDocChange } from 'prosekit/svelte';
	import { defineExtension } from '$lib/modules/prosekit/extensions-main';

	import Toolbar from '$lib/modules/prosekit/ui/toolbar.svelte';
	import BlockHandle from '$lib/modules/prosekit/ui/block-handle.svelte';
	import InlineMenu from '$lib/modules/prosekit/ui/inline-menu.svelte';
	import { DropIndicator } from 'prosekit/svelte/drop-indicator';
	import { CommitRecorder } from 'prosekit/extensions/commit';

	import DocDiffView from './doc-diff-view.svelte';
	import DocSidePanel from './doc-side-panel.svelte';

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
	import { Trash, Save, X, Ellipsis, Camera, LoaderCircle, PanelRight } from '@lucide/svelte';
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
	// The recorder is no longer used by the diff. It is kept only so extensions-main's
	// signature stays unchanged; removing it is a separate cleanup.
	const commitRecorder = new CommitRecorder();
	const editor = createEditor({
		extension: defineExtension(commitRecorder),
		defaultContent: JSON.parse(initialContent)
	});

	// ───────────── Side panel + diff ─────────────
	// The saved document, captured once (before any edit).
	const baseDoc = editor.state.doc;
	const baseDocJSON = editor.getDocJSON();

	let panelOpen = $state(false);
	let hasChanges = $state(false);
	// Raw: large doc JSON shouldn't be deep-proxied.
	let currentDocJSON = $state.raw<NodeJSON>(baseDocJSON);
	// Where the user's cursor is in the main editor; the diff view scrolls to it.
	let focusPos = $state(0);

	function syncCurrentDoc() {
		currentDocJSON = editor.getDocJSON();
	}

	useDocChange(
		() => {
			hasChanges = !editor.state.doc.eq(baseDoc);
			if (panelOpen) syncCurrentDoc();
		},
		{ editor }
	);

	// Follow the cursor (selection moves as well as edits) while the panel is open
	$effect(() =>
		editor.use(
			defineUpdateHandler((view) => {
				if (panelOpen) focusPos = view.state.selection.head;
			})
		)
	);

	// Sync immediately when the panel opens
	$effect(() => {
		if (panelOpen) {
			untrack(() => {
				syncCurrentDoc();
				focusPos = editor.state.selection.head;
			});
		}
	});

	// Clear any pending timer on teardown
	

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
			// On mobile the panel is a dialog too; don't stack two dialogs.
			if (windowSize.isMobile) panelOpen = false;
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

{#snippet panelToggle()}
	{#if isEditing}
		<Button
			variant={panelOpen ? 'secondary' : 'ghost'}
			size="icon"
			class="relative h-8 w-8 shrink-0"
			onclick={() => (panelOpen = !panelOpen)}
			aria-pressed={panelOpen}
		>
			<PanelRight class="h-4 w-4" />
			<span class="sr-only">{panelOpen ? 'Hide side panel' : 'Show side panel'}</span>
			{#if hasChanges && !panelOpen}
				<span class="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-blue-500"></span>
			{/if}
		</Button>
	{/if}
{/snippet}

{#snippet diffView()}
	<DocDiffView schema={editor.schema} parent={baseDocJSON} doc={currentDocJSON} {focusPos} />
{/snippet}

<ProseKit {editor}>
	<!-- Fixed shell: left column (header / toolbar / editor) + optional right panel -->
	<div
		class="fixed inset-0 flex h-dvh overflow-hidden bg-background"
		style="height: calc(100dvh - {windowSize.isMobile ? windowSize.keyboardOffset : 0}px);"
	>
		<!-- Left column: header / toolbar never move, only the editor area scrolls -->
		<div class="flex min-w-0 flex-1 flex-col">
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
						{@render optionsMenu()}
						{@render saveButton()}
						{@render panelToggle()}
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
						{@render optionsMenu()}
						<Button variant="ghost" size="sm" class="h-8 shrink-0" onclick={handleCancel}>
							Cancel
						</Button>
						{@render saveButton()}
						{@render panelToggle()}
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

			<!-- The only scrolling region of this column. `isolate` keeps the block handle below the header/toolbar. -->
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

			<!-- Mobile toolbar: normal flex row at the bottom of the column -->
			{#if windowSize.isMobile && !saveDialogOpen && !panelOpen}
				<div class="shrink-0 border-t bg-background">
					<Toolbar className={toolbarClass} />
				</div>
			{/if}
		</div>

		<!-- Desktop side panel -->
		{#if isEditing && panelOpen && !windowSize.isMobile}
			<aside class="w-[clamp(320px,33%,440px)] shrink-0 border-l bg-background">
				<DocSidePanel title="Changes" onclose={() => (panelOpen = false)}>
					{@render diffView()}
				</DocSidePanel>
			</aside>
		{/if}
	</div>
</ProseKit>

<!-- Mobile panel (dialog) -->
{#if isEditing && windowSize.isMobile}
	<Dialog.Root bind:open={panelOpen}>
		<Dialog.Content class="flex max-h-[80dvh] flex-col gap-3">
			<Dialog.Header>
				<Dialog.Title>Changes</Dialog.Title>
				<Dialog.Description>Compared to the saved version.</Dialog.Description>
			</Dialog.Header>
			<div class="min-h-0 flex-1 overflow-y-auto">
				{@render diffView()}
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
</style>