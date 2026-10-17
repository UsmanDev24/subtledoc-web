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
	import DocOptionsMenu from './doc-options-menu.svelte';
	import DocSaveButton from './doc-save-button.svelte';
	import DocPanelToggle from './doc-panel-toggle.svelte';
	import DocSaveDialog from './doc-save-dialog.svelte';
	import DocEditorSurface from './doc-editor-surface.svelte';
	import { createDocDiffState } from './doc-diff-state.svelte';
	import { createDocActions } from './doc-actions.svelte';

	import { useWindowSize } from '$lib/hooks/window-size.svelte';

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
		extension: defineExtension(),
		defaultContent: JSON.parse(initialContent)
	});

	// ───────────── Side panel + diff ─────────────
	const diff = createDocDiffState(editor);

	// ───────────── Title, save and delete ─────────────
	let title = $derived(initialTitle);

	const actions = createDocActions({
		editor,
		getDocumentId: () => documentId,
		getTitle: () => title,
		// On mobile the panel is a dialog too; don't stack two dialogs.
		onBeforeSaveDialog: () => {
			if (windowSize.isMobile) diff.panelOpen = false;
		}
	});

	const toolbarClass =
		'flex flex-nowrap items-center gap-1 overflow-x-auto p-1 [-ms-overflow-style:none] [scrollbar-width:thin] [&::-webkit-scrollbar]:hidden';

	function handleWindowKeydown(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
			e.preventDefault();
			actions.handleSaveClick();
		}
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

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
				mobileLabel={isEditing ? 'Editing…' : 'New document'}
				oncancel={actions.handleCancel}
			>
				{#snippet menu()}
					{#if isEditing}
						<DocOptionsMenu isDeleting={actions.isDeleting} ondelete={actions.handleDelete} />
					{/if}
				{/snippet}
				{#snippet actionButtons()}
					<DocSaveButton
						saving={actions.isSaving && !actions.saveDialogOpen}
						disabled={actions.isSaving}
						onclick={actions.handleSaveClick}
					/>
					{#if isEditing}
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

			<DocEditorSurface {editor} bind:title isMobile={windowSize.isMobile} />

			<!-- Mobile toolbar: normal flex row at the bottom of the column -->
			{#if windowSize.isMobile && !actions.saveDialogOpen && !diff.panelOpen}
				<div class="shrink-0 border-t bg-background">
					<Toolbar className={toolbarClass} />
				</div>
			{/if}
		</div>

		<!-- Side panel: a sibling AFTER the left column, so it sits on the right.
		     Aside on desktop, dialog on mobile. -->
		{#if isEditing}
			<DocPanel
				bind:open={diff.panelOpen}
				isMobile={windowSize.isMobile}
				title="Changes"
				description="Compared to the saved version."
			>
				<DocDiffView
					schema={editor.schema}
					parent={diff.baseDocJSON}
					doc={diff.currentDocJSON}
					focusPos={diff.focusPos}
				/>
			</DocPanel>
		{/if}
	</div>
</ProseKit>

<!-- Save dialog (edits only) -->
<DocSaveDialog
	bind:open={actions.saveDialogOpen}
	bind:remark={actions.remark}
	bind:createBackup={actions.createBackup}
	isSaving={actions.isSaving}
	canConfirm={actions.canConfirm}
	remarkRequired={actions.remarkRequired}
	onconfirm={actions.confirmSave}
/>

<style>
	/* iOS Safari zooms into any editor field under 16px. */
	@media (max-width: 767px) {
		:global(.ProseMirror) {
			font-size: 16px;
		}
	}
</style>