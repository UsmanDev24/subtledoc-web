<script lang="ts">
	import 'prosekit/basic/style.css';
	import 'prosekit/basic/typography.css';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { createEditor } from 'prosekit/core';
	import { ProseKit } from 'prosekit/svelte';
	import { defineExtension } from '#lib/modules/prosekit/extensions-main.js';

	import Toolbar from '#lib/modules/prosekit/ui/toolbar.svelte';

	import DocHeader from './doc-header.svelte';
	import DocDiffView from './doc-diff-view.svelte';
	import DocPanel, { type DocPanelTab } from './doc-panel.svelte';
	import DocHistoryList from './doc-history-list.svelte';
	import DocHistorySplit from './doc-history-split.svelte';
	import DocOptionsMenu from './doc-options-menu.svelte';
	import DocSaveButton from './doc-save-button.svelte';
	import DocSaveStatus, { type SaveStatus } from './doc-save-status.svelte';
	import DocPanelToggle from './doc-panel-toggle.svelte';
	import DocViewSwitcher, { type DocView } from './doc-view-switcher.svelte';
	import DocSaveDialog from './doc-save-dialog.svelte';
	import DocEditorSurface from './doc-editor-surface.svelte';
	import DocTagsInput from './doc-tags-input.svelte';
	import DocTitleDiff from './doc-title-diff.svelte';
	import { createDocDiffState } from './doc-diff-state.svelte';
	import { createDocActions, type CreatedDoc, type SavedDoc } from './doc-actions.svelte';

	import { useWindowSize } from '#lib/hooks/window-size.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { DocComplete, DocInput } from '../doc-types';

	interface Props {
		documentId?: string;
		initialTitle?: string;
		initialContent?: string;
		initialTags?: DocComplete['tags'];
		/** The update key. A new document gets it when it is created. */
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
		key,
	}: Props = $props();

	// A new document gets its id and key when it is first saved; the page stays open after that.
	let currentId = $derived(documentId);
	let docKey = $derived(key);
	const isEditing = $derived(currentId !== undefined);
	const windowSize = useWindowSize();

	// ───────────── ProseKit ─────────────

	const editor = createEditor({
		extension: defineExtension(true), // editable = true
		defaultContent: JSON.parse(initialContent)
	});

	// ───────────── Side panel + diff ─────────────
	// Desktop: the sidebar is open by default while editing. Mobile: panels replace the editor, so start closed.
	const diff = createDocDiffState(editor, { initialOpen: isEditing && !windowSize.isMobile });
	let panelTab = $state<DocPanelTab>('changes');

	// History is showing (either layout). Editing is paused while it is: the editor stays
	// mounted, just hidden.
	const historyActive = $derived(isEditing && diff.panelOpen && panelTab === 'history');
	// Desktop: the split replaces the toolbar and editor area.
	const historyMode = $derived(historyActive && !windowSize.isMobile);
	// Mobile: picking a snapshot replaces the list with the split; the back bar returns to it.
	const mobileDetail = $derived(
		historyActive && windowSize.isMobile && diff.parentSnapId !== null
	);

	// Leaving history forgets the picked snapshot, so the Changes tab means "my unsaved edits"
	// again and History starts with nothing selected.
	$effect(() => {
		if (!historyActive) diff.resetParent();
	});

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
		// Show the edit URL without navigating, so the editor keeps its cursor
		goto(resolve(`documents/${created.id}/edit`), {});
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
		onSaved: handleSaved,
		onCreated: handleCreated
	});

	const hasUnsaved = $derived(diff.hasChanges || tagsChanged || title.trim() !== savedTitle.trim());

	// What the save indicator shows
	const saveStatus: SaveStatus = $derived(
		docActions.isSaving ? 'saving' : docActions.saveFailed ? 'error' : hasUnsaved ? 'unsaved' : 'saved'
	);

	// ───────────── Autosave ─────────────
	// Saves quietly (no snapshot, no toast) once the user stops editing for a moment. A new document
	// is created by its first autosave (it needs a title). After a
	// failed save it waits until the user retries from the indicator or saves, so a broken
	// connection isn't hit every few seconds.
	const AUTOSAVE_DELAY = 3000;

	const canAutosave = $derived(
		!historyActive &&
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

	// Mobile: one "view" at a time, the editor or a panel tab.
	const mobileView: DocView = $derived(diff.panelOpen ? panelTab : 'edit');

	function selectMobileView(view: DocView) {
		if (view === 'edit') {
			diff.panelOpen = false;
			return;
		}
		panelTab = view;
		diff.panelOpen = true;
	}

	/** Leave the page, asking first if that would throw edits away. */
	function handleClose() {
		if ((diff.hasChanges || tagsChanged) && !confirm('Discard your changes?')) return;
		docActions.handleCancel();
	}

	const toolbarClass =
		'flex flex-nowrap items-center gap-1 overflow-x-auto p-1 [-ms-overflow-style:none] [scrollbar-width:thin] [&::-webkit-scrollbar]:hidden';

	function handleWindowKeydown(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
			e.preventDefault();
			if (historyActive) return; // editing is paused
			// Ctrl/Cmd+S saves right away; adding Shift opens the remark dialog.
			if (e.shiftKey && isEditing) docActions.handleSaveWithRemark();
			else docActions.handleSaveClick();
		}
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />
<svelte:document onvisibilitychange={handleVisibilityChange} />

{#snippet tagsField()}
	{#if historyMode}
		<DocTagsInput {tags} readonly />
	{:else}
		<DocTagsInput bind:tags />
	{/if}
{/snippet}

{#snippet titleDiffField()}
	<DocTitleDiff
		schema={editor.schema}
		{savedTitle}
		snapTitle={diff.parentSnapId ? diff.parentTitle : undefined}
	/>
{/snippet}

{#snippet changesTab()}
	<!-- Sticky so the comparison base stays visible while scrolling the diff.
	     -top-4 on mobile cancels the inline panel's top padding. -->
	<div
		class="sticky -top-4 z-10 flex items-center justify-between gap-2 bg-background py-2 md:top-0"
	>
		<p class="line-clamp-2 min-w-0 text-sm font-medium text-muted-foreground">
			{diff.parentSnapId ? 'The saved version' : 'Your edits'} compared with
			<span class="text-foreground">{diff.parentLabel}</span>
		</p>
		{#if diff.parentSnapId}
			<Button
				variant="ghost"
				size="sm"
				class="h-7 shrink-0 px-2 text-xs"
				onclick={diff.resetParent}
			>
				Reset
			</Button>
		{/if}
	</div>
	<DocDiffView
		schema={editor.schema}
		parent={diff.parentDocJSON}
		doc={diff.diffDocJSON}
		focusPos={diff.parentSnapId ? undefined : diff.focusPos}
	/>
{/snippet}

{#snippet historyTab()}
	{#if currentId}
		<DocHistoryList
			docId={currentId}
			selectedId={diff.parentSnapId}
			onpick={(snap) => {
				diff.setParent(snap);
			}}
		/>
	{/if}
{/snippet}

<ProseKit {editor}>
	<!-- Fixed shell: left column (header / toolbar / editor) + optional right panel -->
	<div
		class="fixed inset-0 flex h-dvh overflow-hidden bg-background"
		style="height: calc(100dvh - {windowSize.isMobile ? windowSize.keyboardOffset : 0}px);"
	>
		<!-- Left column: header / toolbar never move, only the editor area scrolls -->
		<div class="flex min-w-0 flex-1 flex-col">
			<DocHeader
				bind:title
				titleDiff={historyMode ? titleDiffField : undefined}
				isMobile={windowSize.isMobile}
				oncancel={handleClose}
				tags={tagsField}
			>
				{#snippet lead()}
					{#if isEditing}
						<DocViewSwitcher
							view={mobileView}
							hasChanges={diff.hasChanges}
							onselect={selectMobileView}
						/>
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
							onsaveWithRemark={windowSize.isMobile && !historyActive
								? docActions.handleSaveWithRemark
								: undefined}
							onsaveWithoutSnapshot={windowSize.isMobile && !historyActive
								? docActions.handleSaveWithoutSnapshot
								: undefined}
						/>
					{/if}
				{/snippet}
				{#snippet actions()}
					{#if !historyActive}
						{#if isEditing || hasUnsaved}
							<DocSaveStatus status={saveStatus} onretry={docActions.handleSaveClick} />
						{/if}
						<DocSaveButton
							saving={docActions.isSaving && !docActions.saveDialogOpen}
							disabled={docActions.isSaving}
							onclick={docActions.handleSaveClick}
							onsaveWithRemark={isEditing && !windowSize.isMobile
								? docActions.handleSaveWithRemark
								: undefined}
							onsaveWithoutSnapshot={isEditing && !windowSize.isMobile
								? docActions.handleSaveWithoutSnapshot
								: undefined}
						/>
					{/if}
					{#if isEditing && !windowSize.isMobile}
						<DocPanelToggle bind:open={diff.panelOpen} hasChanges={diff.hasChanges} />
					{/if}
				{/snippet}
			</DocHeader>

			<!-- Desktop toolbar -->
			{#if !windowSize.isMobile && !historyMode}
				<div class="relative z-40 shrink-0 border-b bg-background">
					<div class="mx-auto w-full max-w-4xl px-4 sm:px-6">
						<div class="-mx-1.5">
							<Toolbar className={toolbarClass} />
						</div>
					</div>
				</div>
			{/if}

			<!-- On mobile the editor stays mounted (keeps state) but hides while the panel is open -->
			<DocEditorSurface
				{editor}
				bind:title
				isMobile={windowSize.isMobile}
				hidden={(windowSize.isMobile && diff.panelOpen) || historyMode}
				tags={tagsField}
			/>

			<!-- History: replaces the toolbar and editor area (mobile: after a snapshot is picked) -->
			{#if historyMode || mobileDetail}
				<DocHistorySplit
					stacked={windowSize.isMobile}
					onback={windowSize.isMobile ? diff.resetParent : undefined}
					titleDiff={windowSize.isMobile ? titleDiffField : undefined}
					schema={editor.schema}
					savedDoc={diff.baseDocJSON}
					snapDoc={diff.parentSnapId ? diff.parentDocJSON : null}
					snapLabel={diff.parentLabel}
				/>
			{/if}

			<!-- Mobile: the panel takes the editor's place. The header's view switcher picks the tab. -->
			{#if isEditing && windowSize.isMobile}
				<DocPanel
					variant="inline"
					open={diff.panelOpen && !mobileDetail}
					bind:tab={panelTab}
					changes={changesTab}
					history={historyTab}
				/>
			{/if}

			<!-- Mobile toolbar: normal flex row at the bottom of the column -->
			{#if windowSize.isMobile && !docActions.saveDialogOpen && !diff.panelOpen}
				<div class="shrink-0 border-t bg-background">
					<Toolbar className={toolbarClass} />
				</div>
			{/if}
		</div>

		<!-- Desktop: sidebar, a sibling AFTER the left column so it sits on the right -->
		{#if isEditing && !windowSize.isMobile}
			<DocPanel
				open={diff.panelOpen}
				bind:tab={panelTab}
				changes={changesTab}
				history={historyTab}
			/>
		{/if}
	</div>
</ProseKit>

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