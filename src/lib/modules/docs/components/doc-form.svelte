<script lang="ts">
	import 'prosekit/basic/style.css';
	import 'prosekit/basic/typography.css';
	import { beforeNavigate,type BeforeNavigate,  goto, replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { createEditor } from 'prosekit/core';
	import { defineReadonly } from 'prosekit/extensions/readonly';
	import { ProseKit } from 'prosekit/svelte';
	import { defineExtension } from '#lib/modules/prosekit/extensions-main.js';

	import Toolbar from '#lib/modules/prosekit/ui/toolbar.svelte';

	import DocHeader from './doc-header.svelte';
	import DocHistoryPage from './doc-history-page.svelte';
	import DocPanel from './doc-panel.svelte';
	import type { PickedSnap } from './doc-history-list.svelte';
	import DocOptionsMenu from './doc-options-menu.svelte';
	import DocSaveStatus, { type SaveStatus } from './doc-save-status.svelte';
	import DocViewSwitcher, { type DocView } from './doc-view-switcher.svelte';
	import DocSaveDialog from './doc-save-dialog.svelte';
	import DocRestoreDialog from './doc-restore-dialog.svelte';
	import DocEditorSurface from './doc-editor-surface.svelte';
	import DocTagsInput from './doc-tags-input.svelte';
	import { createDocDiffState } from './doc-diff-state.svelte';
	import { PageSettings } from '#lib/modules/prosekit/page-settings.svelte.js';
	import { createDocActions, type CreatedDoc, type SavedDoc } from './doc-actions.svelte';

	import { useWindowSize } from '#lib/hooks/window-size.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { History, Lock, MessageSquare } from '@lucide/svelte';
	import type { DocComplete, DocInput } from '../doc-types';
	import { useSidebar } from '#lib/components/ui/sidebar/context.svelte.js';
	import { SIDEBAR_WIDTH, SIDEBAR_WIDTH_ICON } from '#lib/components/ui/sidebar/constants.js';
	import { fileUploader } from '#lib/modules/prosekit/file-uploader.js';
	
	interface Props {
		documentId?: string;
		initialTitle?: string;
		initialContent?: string;
		initialTags?: DocComplete['tags'];
		key?: string;
	}

	const emptyDoc = JSON.stringify({
		type: 'doc',
		content: [{ type: 'paragraph', attrs: { textAlign: 'left' } }]
	});

	let {
		documentId = undefined,
		initialTitle = '',
		initialContent = emptyDoc,
		initialTags = [],
		key
	}: Props = $props();

	// A new document gets its id and key when it is first saved; the page stays open after that.
	let currentId = $derived(documentId);
	let docKey = $derived(key);
	const isEditing = $derived(currentId !== undefined);
	const windowSize = useWindowSize();

	// ───────────── ProseKit ─────────────

	const editor = createEditor({
		extension: defineExtension(),
		defaultContent: JSON.parse(initialContent)
	});

	// ───────────── Editing / Viewing ─────────────
	// Every document opens in Editing. Viewing makes the same editor readonly.
	let readonly = $state(false);
	$effect(() => {
		if (readonly) return editor.use(defineReadonly()); // the returned function removes it
	});

	// ───────────── Page layout ─────────────
	// Off by default. While it is on, the settings add the page extension to the editor.
	const page = new PageSettings(editor);

	// ───────────── History page + diff ─────────────
	// Closed by default. While it is open it replaces the header, toolbar and editor area.
	// Editing is paused then: the editor stays mounted, just hidden.
	const diff = createDocDiffState(editor);

	// ───────────── Comments panel ─────────────
	// Closed by default. On desktop it is a side panel, on mobile it takes the editor's place.
	let commentsOpen = $state(false);
	let commentDraft = $state('');

	function handleAddComment(text: string) {
		// TODO: send `text` to the comments API, then clear the draft: commentDraft = '';
		void text;
	}

	// ───────────── Title, save and delete ─────────────
	let title = $derived(initialTitle);
	// The saved title and tags. They move forward on save, because the page stays open.
	let savedTitle = $derived(initialTitle);
	let savedTags = $derived<NonNullable<DocInput['tags']>>(initialTags);

	// Tags without an id are new: the backend creates them. Only the ids matter for existing ones.
	let tags = $derived<NonNullable<DocInput['tags']>>(initialTags);
	const tagsChanged = $derived(
		tags.length !== savedTags.length ||
			tags.some((t) => !t.id || !savedTags.some((i) => i.id === t.id))
	);

	/** The page stays open after a save: what was just saved is now the saved version. */
	function handleSaved(saved: SavedDoc) {
		diff.markSaved(saved.doc);
		savedTitle = saved.title;
		// Tags the backend just created now have ids. Keep them so they aren't created again.
		// Without tags in the result (they weren't sent), the current ones stay as they are.
		if (saved.tags) {
			savedTags = saved.tags;
			// Only replace the input if the tags weren't edited while the request ran
			if (JSON.stringify($state.snapshot(tags)) === JSON.stringify(saved.sentTags)) {
				tags = saved.tags;
			}
		}
	}

	/** A new document was created: from now on this page edits it, without reloading. */
	function handleCreated(created: CreatedDoc) {
		currentId = created.id;
		docKey = created.key;
		handleSaved(created);
		// Show the document's URL without navigating, so the editor keeps its cursor
		replaceState(resolve(`documents/${created.id}`), {});
	}
	/** A snapshot was restored: the editor holds its content, now show its title too. */
	function handleRestored(restored: SavedDoc) {
		title = restored.title;
		handleSaved(restored);
	}

	const docActions = createDocActions({
		editor,
		getDocumentId: () => currentId,
		getTitle: () => title,
		getKey: () => docKey,
		// undefined = the backend leaves the tags alone
		getTags: () => (tagsChanged ? tags : undefined),
		// Snapshots are versions of the content and the title (tags are not versioned)
		contentChange: () => diff.hasChanges || title.trim() !== savedTitle.trim(),
		hasUnsaved: () => hasUnsaved,
		onSaved: handleSaved,
		onCreated: handleCreated,
		onRestored: handleRestored,
		onLeave: () => (leaving = true)
	});

	const hasUnsaved = $derived(diff.hasChanges || tagsChanged || title.trim() !== savedTitle.trim());

	// What the save indicator shows
	const saveStatus: SaveStatus = $derived(
		docActions.isSaving
			? 'saving'
			: docActions.saveFailed
				? 'error'
				: hasUnsaved
					? 'unsaved'
					: 'saved'
	);

	// ───────────── Autosave ─────────────
	// Saves quietly (no toast) once the user stops editing for a moment. The first save of a
	// session also creates a snapshot. A new document is created by its first autosave (it needs
	// a title). After a failed save it waits until the user retries from the indicator or saves,
	// so a broken connection isn't hit every few seconds.
	const AUTOSAVE_DELAY = 3000;

	// Also while History is open: editing is paused there, but edits made just before opening it
	// are still waiting to be saved.
	const canAutosave = $derived(
		hasUnsaved &&
			!!title.trim() &&
			!docActions.isSaving &&
			!docActions.saveFailed &&
			!docActions.saveDialogOpen
	);

	$effect(() => {
		// Every edit (content, title or tags) restarts the timer; so does a finished save.
		void [diff.editVersion, title, JSON.stringify(tags)];
		if (!canAutosave) return;
		const timer = setTimeout(docActions.autosave, AUTOSAVE_DELAY);
		return () => clearTimeout(timer);
	});

	/** Leaving or hiding the tab: don't wait for the timer. */
	function handleVisibilityChange() {
		if (document.hidden && canAutosave) docActions.autosave();
	}

	// Mobile: Editing, Viewing, Comments and History in one menu. Comments take the editor's
	// place; History opens the history page.
	const mobileView: DocView = $derived(commentsOpen ? 'comments' : readonly ? 'view' : 'edit');

	function selectMobileView(view: DocView) {
		if (view === 'history') {
			commentsOpen = false;
			diff.historyOpen = true;
		} else if (view === 'comments') {
			commentsOpen = true;
		} else {
			commentsOpen = false;
			readonly = view === 'view';
		}
	}

	// True while unsaved edits are saved before a copy; the copy item shows its spinner meanwhile.
	let preparingCopy = $state(false);

	/**
	 * Create a copy of a version. It opens in a new page, so unsaved edits are saved first.
	 * Only if that fails, the user decides whether to copy anyway and lose them.
	 */
	async function handleCopySnapshot(snap: PickedSnap) {
		if (preparingCopy) return;

		preparingCopy = true;
		try {
			if (hasUnsaved && !(await docActions.saveNow())) {
				if (!confirm("Couldn't save your changes. Copy anyway? They will be lost.")) return;
			}
			await docActions.handleCopy({
				doc: snap.doc,
				title: snap.title,
				// After the save, so tags the backend just created already have their ids
				tags: $state.snapshot(tags)
			});
		} finally {
			preparingCopy = false;
		}
	}

	let restoreOpen = $state(false);
	let restoring = $state(false);
	// The version the restore dialog asks about.
	let restoreTarget = $state.raw<PickedSnap | null>(null);

	/** "Restore this version" on the history page: ask first. */
	function handleRestoreSnapshot(snap: PickedSnap) {
		if (restoring || preparingCopy || docActions.isCopying) return;
		restoreTarget = snap;
		restoreOpen = true;
	}

	/**
	 * Confirmed. Unsaved edits are saved first, so the version being replaced is what the user
	 * last had. Only if that fails, the user decides whether to restore anyway and lose them.
	 */
	async function confirmRestore() {
		const snap = restoreTarget;
		if (!snap || restoring) return;
		restoring = true;
		try {
			if (hasUnsaved && !(await docActions.saveNow())) {
				if (!confirm("Couldn't save your changes. Restore anyway? They will be lost.")) return;
			}
			const restored = await docActions.handleRestore({
				doc: snap.doc,
				title: snap.title,
				remark: `Restored from ${snap.label}`
			});
			if (restored) {
				restoreOpen = false;
				diff.historyOpen = false; // leave History and show the restored document
			}
		} finally {
			restoring = false;
		}
	}

	// ───────────── Leaving the page ─────────────
	// Set when there is nothing left to protect, so the check below is skipped.
	let leaving = false;
	
	// Runs for every way out: sidebar links, Cancel, back button, closing the tab.
	beforeNavigate((navigation) => {
		if (leaving || !hasUnsaved) return;
		navigation.cancel();
		// Closing or reloading the tab: cancel() makes the browser show its own warning.
		if (!navigation.willUnload) void saveThenLeave(navigation);
	});

	/** Save first, then continue to where the user was going. Ask only if saving fails. */
	async function saveThenLeave(navigation: BeforeNavigate) {
		if (!(await docActions.saveNow())) {
			if (!confirm("Couldn't save your changes. Leave anyway? They will be lost.")) return;
			leaving = true;
		}
		if (navigation.type === 'popstate')
			history.go(navigation.delta!); // back / forward
		else goto(navigation.to!.url);
	}

	const sidebarState = useSidebar();
	// Space taken by the app sidebar on the left
	const sidebarOffset = $derived(
		sidebarState.isMobile ? '0px' : sidebarState.open ? SIDEBAR_WIDTH : SIDEBAR_WIDTH_ICON
	);

	const toolbarClass =
		'flex flex-nowrap items-center gap-1 overflow-x-auto p-1 [-ms-overflow-style:none] [scrollbar-width:thin] [&::-webkit-scrollbar]:hidden';
	
	function handleWindowKeydown(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
			e.preventDefault();
			if (diff.historyOpen || readonly) return; // editing is paused
			// Ctrl/Cmd+S saves right away; adding Shift opens the remark dialog.
			if (e.shiftKey && isEditing) docActions.handleSaveWithRemark();
			else docActions.handleSaveClick();
		}
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />
<svelte:document onvisibilitychange={handleVisibilityChange} />

{#snippet tagsField()}
	{#if readonly}
		<DocTagsInput {tags} readonly />
	{:else}
		<DocTagsInput bind:tags />
	{/if}
{/snippet}

<!-- Desktop Editing / Viewing dropdown: in the toolbar when editing, by the title when viewing -->
{#snippet modeMenu()}
	<DocViewSwitcher
		view={readonly ? 'view' : 'edit'}
		views={['edit', 'view']}
		onselect={(view) => (readonly = view === 'view')}
	/>
{/snippet}

{#snippet saveStatusIcon()}
	{#if isEditing || hasUnsaved}
		<DocSaveStatus status={saveStatus} onretry={docActions.handleSaveClick} />
	{/if}
{/snippet}

{#snippet historyButton()}
	<Button
		variant="ghost"
		size="sm"
		class="h-8 shrink-0 gap-1.5"
		onclick={() => (diff.historyOpen = true)}
	>
		<History class="h-4 w-4" />
		History
	</Button>
{/snippet}

{#snippet commentsButton()}
	<Button
		variant={commentsOpen ? 'secondary' : 'ghost'}
		size="sm"
		class="h-8 shrink-0 gap-1.5"
		aria-pressed={commentsOpen}
		onclick={() => (commentsOpen = !commentsOpen)}
	>
		<MessageSquare class="h-4 w-4" />
		Comments
	</Button>
{/snippet}

<!-- Sharing is a v2 feature, so the button is disabled for now. -->
{#snippet shareButton()}
	<span class="shrink-0" title="Sharing is coming soon">
		{#if windowSize.isMobile}
			<Button variant="ghost" size="icon" class="h-9 w-9" disabled>
				<Lock class="h-4 w-4" />
				<span class="sr-only">Share</span>
			</Button>
		{:else}
			<Button variant="secondary" size="sm" class="h-8 gap-1.5 rounded-full" disabled>
				<Lock class="h-4 w-4" />
				Share
			</Button>
		{/if}
	</span>
{/snippet}

<ProseKit {editor}>
	<!-- Fixed shell: header / toolbar / editor, or the history page while it is open -->
	<div
		class="fixed inset-0 flex h-dvh overflow-hidden bg-muted/10 transition-[left] duration-200 ease-linear print:static print:block print:h-auto! print:overflow-visible print:bg-background"
		style:left={sidebarOffset}
		style:height="calc(100dvh - {windowSize.isMobile ? windowSize.keyboardOffset : 0}px)"
	>
		<!-- Left column: header / toolbar never move, only the editor area scrolls -->
		<div class="flex min-w-0 flex-1 flex-col print:block">
			{#if !diff.historyOpen}
				<div class="contents print:hidden">
					<DocHeader
						bind:title
						editable={!readonly}
						isMobile={windowSize.isMobile}
						oncancel={docActions.handleCancel}
						tags={tagsField}
						afterTitle={saveStatusIcon}
					>
						{#snippet lead()}
							{#if isEditing}
								<DocViewSwitcher view={mobileView} onselect={selectMobileView} />
							{:else}
								<span class="px-2 text-sm font-medium text-muted-foreground">New document</span>
							{/if}
						{/snippet}
						{#snippet menu()}
							{#if isEditing}
								<DocOptionsMenu
									vertical={windowSize.isMobile}
									isDeleting={docActions.isDeleting}
									ondelete={docActions.handleDelete}
									onsaveWithRemark={!readonly ? docActions.handleSaveWithRemark : undefined}
									onsaveWithoutSnapshot={!readonly
										? docActions.handleSaveWithoutSnapshot
										: undefined}
								/>
							{/if}
						{/snippet}
						{#snippet actions()}
							{#if readonly && !windowSize.isMobile}
								{@render modeMenu()}
							{/if}
							{#if windowSize.isMobile}
								{@render saveStatusIcon()}
							{/if}
							{#if isEditing && !windowSize.isMobile}
								{@render historyButton()}
								{@render commentsButton()}
							{/if}
							{@render shareButton()}
						{/snippet}
					</DocHeader>
				</div>
			{/if}

			<!-- Desktop toolbar -->
			{#if !windowSize.isMobile && !diff.historyOpen && !readonly}
				<div class="relative z-40 shrink-0 px-3 pb-2 print:hidden">
					<div class="flex w-full items-center rounded-full bg-muted/30 px-3">
						<div class="-mx-1.5 min-w-0 flex-1">
							<Toolbar uploader={fileUploader} className={toolbarClass} {page} />
						</div>
						{#if isEditing}
							{@render modeMenu()}
						{/if}
					</div>
				</div>
			{/if}

			<!-- The editor stays mounted (keeps state) but hides while the history page or, on mobile, comments are open -->
			<DocEditorSurface
				{editor}
				bind:title
				editable={!readonly}
				isMobile={windowSize.isMobile}
				hidden={diff.historyOpen || (windowSize.isMobile && commentsOpen)}
				tags={tagsField}
				zoom={page.zoom}
			/>

			<!-- History: replaces the header, toolbar and editor area -->
			{#if isEditing && diff.historyOpen && currentId}
				<DocHistoryPage
					docId={currentId}
					schema={editor.schema}
					startDoc={diff.startDocJSON}
					startTitle={initialTitle}
					currentDoc={diff.currentDocJSON}
					currentTitle={title}
					isMobile={windowSize.isMobile}
					onclose={() => (diff.historyOpen = false)}
					onrestore={readonly ? undefined : handleRestoreSnapshot}
					oncopy={handleCopySnapshot}
					copying={docActions.isCopying || preparingCopy}
				/>
			{/if}

			<!-- Mobile: comments take the editor's place. The header's view menu opens and closes them. -->
			{#if isEditing && windowSize.isMobile && !diff.historyOpen}
				<div class="contents print:hidden">
					<DocPanel
						variant="inline"
						open={commentsOpen}
						bind:draft={commentDraft}
						onclose={() => (commentsOpen = false)}
						onsubmit={handleAddComment}
					/>
				</div>
			{/if}

			<!-- Mobile toolbar: normal flex row at the bottom of the column -->
			{#if windowSize.isMobile && !docActions.saveDialogOpen && !diff.historyOpen && !commentsOpen && !readonly}
				<div class="shrink-0 border border-muted/80 bg-muted/20 print:hidden">
					<Toolbar uploader={fileUploader} className={toolbarClass} {page} />
				</div>
			{/if}
		</div>

		<!-- Desktop: comments, a sibling AFTER the left column so it sits on the right -->
		{#if isEditing && !windowSize.isMobile && !diff.historyOpen}
			<div class="contents print:hidden">
				<DocPanel
					open={commentsOpen}
					bind:draft={commentDraft}
					onclose={() => (commentsOpen = false)}
					onsubmit={handleAddComment}
				/>
			</div>
		{/if}
	</div>
</ProseKit>

<DocRestoreDialog
	bind:open={restoreOpen}
	label={restoreTarget?.label ?? ''}
	{restoring}
	onconfirm={confirmRestore}
/>

<!-- Save dialog (edits only) -->
<DocSaveDialog
	bind:open={docActions.saveDialogOpen}
	bind:remark={docActions.remark}
	isSaving={docActions.isSaving}
	canConfirm={docActions.canConfirm}
	onconfirm={docActions.confirmSave}
/>

<style>
	/* iOS Safari zooms into any editor field under 16px. */
	@media (max-width: 767px) {
		:global(.ProseMirror) {
			font-size: 16px;
		}
	}
</style>
