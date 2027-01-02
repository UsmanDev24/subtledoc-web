<script lang="ts">
	import { createEditor, type NodeJSON } from 'prosekit/core';
	import type { Schema } from '@prosekit/pm/model';
	import { defineExtension } from '#lib/modules/prosekit/extensions-diff.js';
	import { commitBetween } from '#lib/modules/prosekit/commit-between.js';
	import { ProseKit } from 'prosekit/svelte';
	interface Props {
		/** Schema of the main editor, used to parse both docs. */
		schema: Schema;
		/** The older doc. */
		parent: NodeJSON;
		/** The newer doc. */
		doc: NodeJSON;
	}

	let { schema, parent, doc }: Props = $props();

	const commit = $derived(commitBetween(schema, parent, doc));
	const diffEditor = $derived(commit ? createEditor({ extension: defineExtension(commit) }) : null);
</script>

{#if diffEditor}
	<!-- <ProseKit> only sets up Svelte node views (e.g. images) for its first editor,
	     so it is recreated together with the editor. -->
	{#key diffEditor}
		<ProseKit editor={diffEditor}>
			<div {@attach diffEditor.mount} class="ProseMirror diff-view text-sm outline-none"></div>
		</ProseKit>
	{/key}
{:else}
	<p class="py-10 text-center text-sm text-muted-foreground">No changes yet.</p>
{/if}

<style>
	/* Class names come from the commit viewer extension. */
	:global(.diff-view .prosekit-commit-addition) {
		background: rgba(11, 231, 7, 0.4);
	}
	:global(.diff-view .prosekit-commit-deletion) {
		background: rgba(237, 5, 5, 0.4);
		text-decoration: line-through;
	}
</style>
