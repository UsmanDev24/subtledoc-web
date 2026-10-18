<script lang="ts">
	import 'prosekit/basic/style.css';
	import 'prosekit/basic/typography.css';
	import { createEditor } from 'prosekit/core';
	import { ProseKit } from 'prosekit/svelte';
	import { defineExtension } from '$lib/modules/prosekit/extensions-main';

	import Toolbar from '$lib/modules/prosekit/ui/toolbar.svelte';

	import DocHeader from './doc-header.svelte';
	import DocDiffView from './doc-diff-view.svelte';
	import DocPanel from './doc-panel.svelte';
	import DocSideContent, { type DocPanelTab } from './doc-side-content.svelte';
	import DocTabBar from './doc-tab-bar.svelte';
	import DocHistoryList from './doc-history-list.svelte';
	import DocOptionsMenu from './doc-options-menu.svelte';
	import DocSaveButton from './doc-save-button.svelte';
	import DocPanelToggle from './doc-panel-toggle.svelte';
	import DocViewSwitcher, { type DocView } from './doc-view-switcher.svelte';
	import DocSaveDialog from './doc-save-dialog.svelte';
	import DocEditorSurface from './doc-editor-surface.svelte';
	import { createDocDiffState } from './doc-diff-state.svelte';
	import { createDocActions } from './doc-actions.svelte';

	import { useWindowSize } from '$lib/hooks/window-size.svelte';
	import { Button } from '$lib/components/ui/button/index.js';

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
	const panelTabs: DocPanelTab[] = ['changes', 'history'];

	// ───────────── Title, save and delete ─────────────
	let title = $derived(initialTitle);

	const docActions = createDocActions({
		editor,
		getDocumentId: () => documentId,
		getTitle: () => title
	});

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
		if (diff.hasChanges && !confirm('Discard your changes?')) return;
		docActions.handleCancel();
	}

	const toolbarClass =
		'flex flex-nowrap items-center gap-1 overflow-x-auto p-1 [-ms-overflow-style:none] [scrollbar-width:thin] [&::-webkit-scrollbar]:hidden';

	function handleWindowKeydown(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
			e.preventDefault();
			docActions.handleSaveClick();
		}
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#snippet sideContent()}
	<DocSideContent tab={panelTab}>
		{#snippet changes()}
			<div class="mb-3 flex items-center justify-between gap-2">
				<p class="text-xs text-muted-foreground">Your edits compared with {diff.parentLabel}</p>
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
				doc={diff.currentDocJSON}
				focusPos={diff.focusPos}
			/>
		{/snippet}
		{#snippet history()}
			{#if documentId}
				<DocHistoryList
					docId={documentId}
					selectedId={diff.parentSnapId}
					onpick={(snap) => {
						diff.setParent(snap);
						panelTab = 'changes';
					}}
				/>
			{/if}
		{/snippet}
	</DocSideContent>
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
				isMobile={windowSize.isMobile}
				oncancel={handleClose}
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
						/>
					{/if}
				{/snippet}
				{#snippet actions()}
					<DocSaveButton
						saving={docActions.isSaving && !docActions.saveDialogOpen}
						disabled={docActions.isSaving}
						onclick={docActions.handleSaveClick}
					/>
					{#if isEditing && !windowSize.isMobile}
						<DocPanelToggle bind:open={diff.panelOpen} hasChanges={diff.hasChanges} />
					{/if}
				{/snippet}
			</DocHeader>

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

			<!-- On mobile the editor stays mounted (keeps state) but hides while the panel is open -->
			<DocEditorSurface
				{editor}
				bind:title
				isMobile={windowSize.isMobile}
				hidden={windowSize.isMobile && diff.panelOpen}
			/>

			<!-- Mobile: the panel takes the editor's place. The header's view switcher picks the tab. -->
			{#if isEditing && windowSize.isMobile && diff.panelOpen}
				<div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
					{@render sideContent()}
				</div>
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
			<DocPanel open={diff.panelOpen}>
				{#snippet header()}
					<DocTabBar bind:tab={panelTab} tabs={panelTabs} />
				{/snippet}
				{@render sideContent()}
			</DocPanel>
		{/if}
	</div>
</ProseKit>

<!-- Save dialog (edits only) -->
<DocSaveDialog
	bind:open={docActions.saveDialogOpen}
	bind:remark={docActions.remark}
	bind:createBackup={docActions.createBackup}
	isSaving={docActions.isSaving}
	canConfirm={docActions.canConfirm}
	remarkRequired={docActions.remarkRequired}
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