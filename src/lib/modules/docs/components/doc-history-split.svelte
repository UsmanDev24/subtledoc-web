<script lang="ts">
	import type { NodeJSON } from 'prosekit/core';
	import type { Schema } from '@prosekit/pm/model';
	import DocSnapshotView from './doc-snapshot-view.svelte';
	import DocDiffView from './doc-diff-view.svelte';

	interface Props {
		/** Schema of the main editor, used to parse both docs. */
		schema: Schema;
		/** The latest saved document. */
		savedDoc: NodeJSON;
		/** The picked snapshot's content, or null while nothing is picked. */
		snapDoc: NodeJSON | null;
		/** How to refer to the picked snapshot, e.g. `snapshot “Fixed typos”`. */
		snapLabel: string;
	}

	let { schema, savedDoc, snapDoc, snapLabel }: Props = $props();
</script>

<!-- Desktop history mode: snapshot on the left, what changed since then in the middle. -->
<div class="grid min-h-0 flex-1 grid-cols-2 divide-x">
	<section class="flex min-h-0 min-w-0 flex-col">
		<div class="flex h-12 shrink-0 items-center border-b px-4">
			<p class="min-w-0 truncate text-sm font-medium text-muted-foreground first-letter:uppercase">
				{snapDoc ? snapLabel : 'Snapshot'}
			</p>
		</div>
		<div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
			{#if snapDoc}
				<DocSnapshotView doc={snapDoc} />
			{:else}
				<p class="py-10 text-center text-sm text-muted-foreground">
					Pick a snapshot to preview it.
				</p>
			{/if}
		</div>
	</section>

	<section class="flex min-h-0 min-w-0 flex-col">
		<div class="flex h-12 shrink-0 items-center border-b px-4">
			<p class="min-w-0 truncate text-sm font-medium text-muted-foreground">
				Latest saved · changes since then
			</p>
		</div>
		<div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
			{#if snapDoc}
				<DocDiffView {schema} parent={snapDoc} doc={savedDoc} />
			{:else}
				<p class="py-10 text-center text-sm text-muted-foreground">
					Pick a snapshot to see what changed since then.
				</p>
			{/if}
		</div>
	</section>
</div>