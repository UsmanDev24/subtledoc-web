<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Content of the header row (the tab bar). */
		header: Snippet;
		children: Snippet;
	}

	let { header, children }: Props = $props();
</script>

<div class="flex h-full min-h-0 flex-col">
	<!-- Same height as the editor's top bar so the two columns line up -->
	<div class="flex h-14 shrink-0 items-center px-4">
		{@render header()}
	</div>

	<div class="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
		{@render children()}
	</div>
</div>