<script lang="ts">
	import { createEditor, union, type NodeJSON } from 'prosekit/core';
	import { defineExtension } from '#lib/modules/prosekit/extensions-main.js';
	import { defineReadonly } from 'prosekit/extensions/readonly';

	interface Props {
		/** The snapshot's content, already parsed. */
		doc: NodeJSON;
	}

	let { doc }: Props = $props();

	// Same extension as the main editor (readonly), so the snapshot renders exactly like the
	// document does. Rebuilt whenever another snapshot is picked.
	const snapshotEditor = $derived(
		createEditor({
			extension: union(defineExtension(), defineReadonly()),
			defaultContent: doc
		})
	);
</script>

<div
	{@attach snapshotEditor.mount}
	class="ProseMirror pl-2 outline-none [&_span[data-mention=tag]]:text-violet-500 [&_span[data-mention=user]]:text-blue-500"
></div>
