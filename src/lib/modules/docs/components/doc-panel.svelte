<script lang="ts">
	import type { Snippet } from 'svelte';
	import DocSidePanel from './doc-side-panel.svelte';

	interface Props {
		open: boolean;
		title: string;
		children: Snippet;
	}

	let { open = $bindable(), title, children }: Props = $props();
</script>

<!-- Desktop sidebar. On mobile the panel is rendered in place of the editor instead. -->
{#if open}
	<aside class="w-[clamp(320px,33%,440px)] shrink-0 border-l bg-background">
		<DocSidePanel {title} onclose={() => (open = false)}>
			{@render children()}
		</DocSidePanel>
	</aside>
{/if}