<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { NodeJSON } from 'prosekit/core';
	import type { Schema } from '@prosekit/pm/model';
	import { ArrowLeft, Copy, EllipsisVertical, LoaderCircle, RotateCcw } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import DocSnapshotView from './doc-snapshot-view.svelte';
	import DocDiffView from './doc-diff-view.svelte';

	interface Props {
		/** Schema of the main editor, used to parse both docs. */
		schema: Schema;
		/** The document as it is in the editor now. */
		currentDoc: NodeJSON;
		/** The picked snapshot's content, or null while nothing is picked. */
		snapDoc: NodeJSON | null;
		/** How to refer to the picked snapshot, e.g. `snapshot “Fixed typos”`. */
		snapLabel: string;
		/** Mobile: stack the panes (snapshot on top, diff below) instead of side by side. */
		stacked?: boolean;
		/** Shows a back bar above the panes (mobile: back to the list). */
		onback?: () => void;
		/** Shown in the back bar, right of the back button (mobile: the title diff). */
		titleDiff?: Snippet;
		/** Restore changes the document, so it only exists where editing is possible: without a handler the item is left out. */
		onrestore?: () => void;
		/** Create a copy. Disabled until a handler is given. */
		oncopy?: () => void;
		/** A copy is being created: the item shows a spinner and can't be used again. */
		copying?: boolean;
	}

	let {
		schema,
		currentDoc,
		snapDoc,
		snapLabel,
		stacked = false,
		onback,
		titleDiff,
		onrestore,
		oncopy,
		copying = false
	}: Props = $props();

	const headerHeight = $derived(stacked ? 'h-10' : 'h-12');
</script>

{#if onback}
	<div class="flex h-11 shrink-0 items-center gap-1 border-b px-2">
		<Button variant="ghost" size="sm" class="h-8 shrink-0 gap-1.5 px-2" onclick={onback}>
			<ArrowLeft class="h-4 w-4" />
			History
		</Button>
		{#if titleDiff}
			<div class="min-w-0 flex-1">{@render titleDiff()}</div>
		{/if}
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
		<div class="flex {headerHeight} shrink-0 items-center gap-1 border-b pr-2 pl-4">
			<p
				class="min-w-0 flex-1 truncate text-sm font-medium text-muted-foreground first-letter:uppercase"
			>
				{snapDoc ? snapLabel : 'Snapshot'}
			</p>
			<!-- Actions for the picked snapshot. Only the header is fixed, the content scrolls. -->
			{#if snapDoc}
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Button {...props} variant="ghost" size="icon" class="h-8 w-8 shrink-0">
								<EllipsisVertical class="h-4 w-4" />
								<span class="sr-only">Snapshot actions</span>
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" class="w-48">
						{#if onrestore}
							<DropdownMenu.Item class="gap-2" onclick={onrestore}>
								<RotateCcw class="h-4 w-4" />
								Restore this version
							</DropdownMenu.Item>
						{/if}
						<!-- Stays open while copying, so the spinner can be seen -->
						<DropdownMenu.Item
							class="gap-2"
							onclick={oncopy}
							disabled={!oncopy || copying}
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
			{/if}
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
		<div class="flex {headerHeight} shrink-0 items-center border-b px-4">
			<p class="min-w-0 truncate text-sm font-medium text-muted-foreground">
				Current version · changes since then
			</p>
		</div>
		<div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
			{#if snapDoc}
				<DocDiffView {schema} parent={snapDoc} doc={currentDoc} />
			{:else}
				<p class="py-10 text-center text-sm text-muted-foreground">
					Pick a snapshot to see what changed since then.
				</p>
			{/if}
		</div>
	</section>
</div>