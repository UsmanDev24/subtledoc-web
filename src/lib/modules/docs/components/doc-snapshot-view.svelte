<script lang="ts">
	import { createEditor, type NodeJSON } from 'prosekit/core';
	import { defineExtension } from '#lib/modules/prosekit/extensions-main.js';

	interface Props {
		/** The snapshot's content, already parsed. */
		doc: NodeJSON;
	}

	let { doc }: Props = $props();

	// Same extension as the main editor (readonly), so the snapshot renders exactly like the
	// document does. Rebuilt whenever another snapshot is picked.
	const snapshotEditor = $derived(
		createEditor({
			extension: defineExtension(false), // editable = false
			defaultContent: doc
		})
	);
</script>

<div
	{@attach snapshotEditor.mount}
	class="ProseMirror pl-2 outline-none [&_span[data-mention=tag]]:text-violet-500 [&_span[data-mention=user]]:text-blue-500"
></div>