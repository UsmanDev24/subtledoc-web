<script lang="ts">
	import type { NodeJSON } from 'prosekit/core';
	import type { Schema } from '@prosekit/pm/model';
	import { ArrowLeft } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import DocSnapshotView from './doc-snapshot-view.svelte';
	import DocDiffView from './doc-diff-view.svelte';
	import { titleToDocJSON } from './doc-title-doc';

	interface Props {
		/** Schema of the main editor, used to parse both docs. */
		schema: Schema;
		/** The latest saved document. */
		savedDoc: NodeJSON;
		/** The picked snapshot's content, or null while nothing is picked. */
		snapDoc: NodeJSON | null;
		/** The latest saved title. */
		savedTitle: string;
		/** The picked snapshot's title. */
		snapTitle: string;
		/** How to refer to the picked snapshot, e.g. `snapshot “Fixed typos”`. */
		snapLabel: string;
		/** Mobile: stack the panes (snapshot on top, diff below) instead of side by side. */
		stacked?: boolean;
		/** Shows a back bar above the panes (mobile: back to the list). */
		onback?: () => void;
	}

	let {
		schema,
		savedDoc,
		snapDoc,
		savedTitle,
		snapTitle,
		snapLabel,
		stacked = false,
		onback
	}: Props = $props();

	const titleChanged = $derived(snapTitle.trim() !== savedTitle.trim());

	const headerHeight = $derived(stacked ? 'h-10' : 'h-12');
</script>

{#if onback}
	<div class="flex h-11 shrink-0 items-center border-b px-2">
		<Button variant="ghost" size="sm" class="h-8 gap-1.5 px-2" onclick={onback}>
			<ArrowLeft class="h-4 w-4" />
			History
		</Button>
	</div>
{/if}

<!-- Desktop: snapshot on the left, what changed since then in the middle.
     Mobile (stacked): snapshot on top, what changed since then below. -->
<div
	class="grid min-h-0 flex-1 {stacked
		? 'grid-rows-[minmax(0,1fr)_minmax(0,1fr)] divide-y'
		: 'grid-cols-2 divide-x'}"
>
	<section class="flex min-h-0 min-w-0 flex-col">
		<div class="flex {headerHeight} shrink-0 items-center border-b px-4">
			<p class="min-w-0 truncate text-sm font-medium text-muted-foreground first-letter:uppercase">
				{snapDoc ? snapLabel : 'Snapshot'}
			</p>
		</div>
		<div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
			{#if snapDoc}
				<h2 class="mb-4 pl-2 text-2xl font-semibold break-words">{snapTitle}</h2>
				<DocSnapshotView doc={snapDoc} />
			{:else}
				<p class="py-10 text-center text-sm text-muted-foreground">
					Pick a snapshot to preview it.
				</p>
			{/if}
		</div>
	</section>

	<section class="flex min-h-0 min-w-0 flex-col">
		<div class="flex {headerHeight} shrink-0 items-center border-b px-4">
			<p class="min-w-0 truncate text-sm font-medium text-muted-foreground">
				Latest saved · changes since then
			</p>
		</div>
		<div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
			{#if snapDoc}
				{#if titleChanged}
					<div class="mb-4">
						<DocDiffView
							{schema}
							parent={titleToDocJSON(snapTitle)}
							doc={titleToDocJSON(savedTitle)}
							class="text-2xl font-semibold"
						/>
					</div>
				{/if}
				<DocDiffView {schema} parent={snapDoc} doc={savedDoc} />
			{:else}
				<p class="py-10 text-center text-sm text-muted-foreground">
					Pick a snapshot to see what changed since then.
				</p>
			{/if}
		</div>
	</section>
</div>