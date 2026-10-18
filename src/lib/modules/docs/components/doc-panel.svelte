<script lang="ts">
	import type { Snippet } from 'svelte';
	import DocSidePanel from './doc-side-panel.svelte';

	interface Props {
		open: boolean;
		header: Snippet;
		children: Snippet;
	}

	let { open, header, children }: Props = $props();
</script>

<!-- Desktop sidebar, opened and closed from the toggle in the main header.
     On mobile the panel content is rendered in place of the editor instead. -->
{#if open}
	<aside class="w-[clamp(320px,33%,440px)] shrink-0 border-l bg-background">
		<DocSidePanel {header}>
			{@render children()}
		</DocSidePanel>
	</aside>
{/if}