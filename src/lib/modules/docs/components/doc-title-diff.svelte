<script lang="ts">
	import type { Schema } from '@prosekit/pm/model';
	import { ChevronDown } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import DocDiffView from './doc-diff-view.svelte';
	import DocSnapshotView from './doc-snapshot-view.svelte';
	import { titleToDocJSON } from './doc-title-doc';

	interface Props {
		/** Schema of the main editor, used to parse the titles. */
		schema: Schema;
		/** The title as it is now. */
		currentTitle: string;
		/** The picked snapshot's title. Leave it out while nothing is picked. */
		snapTitle?: string;
	}

	let { schema, currentTitle, snapTitle }: Props = $props();

	const changed = $derived(snapTitle !== undefined && snapTitle.trim() !== currentTitle.trim());

	let line = $state<HTMLElement>();
	let truncated = $state(false);

	// The title is cut off when its text is wider than the box it sits in.
	function measure() {
		const text = line?.querySelector('.ProseMirror > *'); // the title's heading
		truncated = !!text && text.scrollWidth > text.clientWidth;
	}

	$effect(() => {
		if (!line) return;
		void [currentTitle, snapTitle]; // measure again when the title changes
		const frame = requestAnimationFrame(measure); // wait for the editor to mount
		const observer = new ResizeObserver(measure); // and when the available width changes
		observer.observe(line);
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
		};
	});
</script>

<!-- The current title with the snapshot's differences marked. Unchanged titles (or no snapshot
     picked yet) are shown as plain text, because a diff with no changes shows nothing. -->
{#snippet title()}
	{#if changed}
		<DocDiffView
			{schema}
			parent={titleToDocJSON(snapTitle ?? '')}
			doc={titleToDocJSON(currentTitle)}
		/>
	{:else}
		<DocSnapshotView doc={titleToDocJSON(currentTitle)} />
	{/if}
{/snippet}

<div class="flex min-w-0 items-center gap-1">
	<div bind:this={line} class="title-line min-w-0 flex-1">
		{@render title()}
	</div>

	{#if truncated}
		<Popover.Root>
			<Popover.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="ghost"
						size="icon"
						class="h-6 w-6 shrink-0"
						aria-label="Show the full title"
					>
						<ChevronDown class="h-4 w-4" />
					</Button>
				{/snippet}
			</Popover.Trigger>
			<Popover.Content align="start" class="mt-0 w-[min(32rem,90vw)]">
				{@render title()}
			</Popover.Content>
		</Popover.Root>
	{/if}
</div>

<style>
	/* One line with an ellipsis, on the title's heading itself (`> *`, whatever its level).
	   It stays a normal block: an inline heading inside a smaller line adds space above it. */
	.title-line :global(.ProseMirror > *) {
		overflow: hidden;
		white-space: nowrap;
		margin-top: 0px;
		text-overflow: ellipsis;
	}
</style>