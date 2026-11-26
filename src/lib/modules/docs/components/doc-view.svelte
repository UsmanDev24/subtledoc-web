<script lang="ts">
	import 'prosekit/basic/style.css';
	import 'prosekit/basic/typography.css';
	import { createEditor } from 'prosekit/core';
	import { ProseKit } from 'prosekit/svelte';
	import { defineExtension } from '#lib/modules/prosekit/extensions-main.js';

	import DocHeader from './doc-header.svelte';
	import DocEditorSurface from './doc-editor-surface.svelte';
	import DocTagsInput from './doc-tags-input.svelte';
	import DocTitleDiff from './doc-title-diff.svelte';
	import DocPanel, { type DocPanelTab } from './doc-panel.svelte';
	import DocPanelToggle from './doc-panel-toggle.svelte';
	import DocViewSwitcher, { type DocView } from './doc-view-switcher.svelte';
	import DocOptionsMenu from './doc-options-menu.svelte';
	import DocHistoryList from './doc-history-list.svelte';
	import DocHistorySplit from './doc-history-split.svelte';
	import { createDocDiffState } from './doc-diff-state.svelte';
	import { createDocActions } from './doc-actions.svelte';

	import { useWindowSize } from '#lib/hooks/window-size.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import { Pencil } from '@lucide/svelte';
	import type { DocComplete } from '../doc-types';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	interface Props {
		documentId: string;
		title: string;
		/** The saved document, as a JSON string. */
		content: string;
		tags?: DocComplete['tags'];
	}

	let { documentId, title, content, tags = [] }: Props = $props();

	const windowSize = useWindowSize();

	// ───────────── ProseKit (readonly) ─────────────
	const editor = createEditor({
		extension: defineExtension(false), // editable = false
		defaultContent: JSON.parse(content)
	});

	// ───────────── Side panel ─────────────
	// Closed by default: the page is for reading. The editor's content is the saved doc,
	// so snapshots are compared against it.
	const diff = createDocDiffState(editor);
	let panelTab = $state<DocPanelTab>('history');
	// History only: the page is readonly, so there are no unsaved edits for a Changes tab to show.
	const panelTabs: DocPanelTab[] = ['history'];

	// History is showing (either layout): the document is replaced by the picked snapshot next
	// to its diff with the saved version.
	const historyActive = $derived(diff.panelOpen && panelTab === 'history');
	// Desktop: the split replaces the document.
	const historyMode = $derived(historyActive && !windowSize.isMobile);
	// Mobile: picking a snapshot replaces the list with the split; the back bar returns to it.
	const mobileDetail = $derived(
		historyActive && windowSize.isMobile && diff.snapId !== null
	);

	// Leaving history forgets the picked snapshot, so History starts with nothing selected.
	$effect(() => {
		if (!historyActive) diff.clearSnap();
	});

	// Mobile: one "view" at a time, the document or a panel tab.
	const mobileView: DocView = $derived(diff.panelOpen ? panelTab : 'edit');

	function selectMobileView(view: DocView) {
		if (view === 'edit') {
			diff.panelOpen = false;
			return;
		}
		panelTab = view;
		diff.panelOpen = true;
	}

	// Reused only for delete (and its "deleting" state).
	const docActions = createDocActions({
		editor,
		getDocumentId: () => documentId,
		getTitle: () => title,
		getTags: () => tags,
		contentChange: () => false // only change while editing
	});

	/** Create a copy of the picked snapshot and open it. */
	function handleCopySnapshot() {
		if (!diff.snapDocJSON) return;
		void docActions.handleCopy({
			doc: diff.snapDocJSON,
			title: diff.snapTitle ?? title,
			tags: $state.snapshot(tags)
		});
	}

	function handleEdit() {
		goto(resolve(`documents/${documentId}/edit`));
	}
	const sidebar = Sidebar.useSidebar();
</script>

{#snippet tagsField()}
	<DocTagsInput {tags} readonly />
{/snippet}

{#snippet titleDiffField()}
	<DocTitleDiff
		schema={editor.schema}
		currentTitle={title}
		snapTitle={diff.snapTitle}
	/>
{/snippet}

{#snippet historyTab()}
	<DocHistoryList
		docId={documentId}
		selectedId={diff.snapId}
		onpick={(snap) => {
			diff.pickSnap(snap);
		}}
	/>
{/snippet}

<ProseKit {editor}>
	<!-- Sits inside the app layout (the app sidebar stays visible), so no fixed full-screen shell. -->
	<div
		class=" {sidebar.open && !sidebar.isMobile ? 'w-[calc(100vw-16rem)]' : ''} {!sidebar.isMobile &&
		!sidebar.open
			? 'w-[calc(100vw-3rem)]'
			: ''} flex h-dvh overflow-hidden bg-background"
	>
		<!-- Left column: header never moves, only the document scrolls -->
		<div class="flex min-w-0 flex-1 flex-col">
			<!-- No back button: the app sidebar handles navigation, and this opens it -->
			<DocHeader
				{title}
				editable={false}
				titleDiff={historyMode ? titleDiffField : undefined}
				isMobile={windowSize.isMobile}
				mobileLabel="Viewing"
				tags={undefined}
			>
				{#snippet start()}
					<Sidebar.Trigger class="-ml-1 shrink-0" />
					<!-- Full-height divider, as in the app's other headers (h-12 mobile bar, h-14 desktop bar) -->
					<Separator
						orientation="vertical"
						class="mr-2 {windowSize.isMobile ? 'h-12!' : 'h-14!'}"
					/>
				{/snippet}
				{#snippet lead()}
					<DocViewSwitcher
						editable={false}
						view={mobileView}
						views={['edit', 'history']}
						onselect={selectMobileView}
					/>
				{/snippet}
				{#snippet menu()}
					<DocOptionsMenu
						vertical={windowSize.isMobile}
						isDeleting={docActions.isDeleting}
						ondelete={docActions.handleDelete}
					/>
				{/snippet}
				{#snippet actions()}
					<Button size="sm" class="h-8 gap-1.5" onclick={handleEdit}>
						<Pencil class="h-4 w-4" />
						Edit
					</Button>
					{#if !windowSize.isMobile}
						<DocPanelToggle bind:open={diff.panelOpen} />
					{/if}
				{/snippet}
			</DocHeader>

			<!-- On mobile the document stays mounted but hides while a panel tab is shown -->
			<DocEditorSurface
				{editor}
				{title}
				editable={false}
				isMobile={windowSize.isMobile}
				hidden={(windowSize.isMobile && diff.panelOpen) || historyMode}
				tags={tags.length ? tagsField : undefined}
			/>

			<!-- History: replaces the document (mobile: after a snapshot is picked) -->
			{#if historyMode || mobileDetail}
				<DocHistorySplit
					stacked={windowSize.isMobile}
					onback={windowSize.isMobile ? diff.clearSnap : undefined}
					titleDiff={windowSize.isMobile ? titleDiffField : undefined}
					schema={editor.schema}
					currentDoc={diff.currentDocJSON}
					snapDoc={diff.snapDocJSON}
					snapLabel={diff.snapLabel}
					oncopy={handleCopySnapshot}
					copying={docActions.isCopying}
				/>
			{/if}

			<!-- Mobile: the panel takes the document's place. The header's view switcher picks the tab. -->
			{#if windowSize.isMobile}
				<DocPanel
					variant="inline"
					open={diff.panelOpen && !mobileDetail}
					bind:tab={panelTab}
					history={historyTab}
				/>
			{/if}
		</div>
		<!-- Desktop: sidebar, a sibling AFTER the left column so it sits on the right -->
		{#if !windowSize.isMobile}
			<DocPanel
				open={diff.panelOpen}
				bind:tab={panelTab}
				tabs={panelTabs}
				history={historyTab}
			/>
		{/if}
	</div>
</ProseKit>