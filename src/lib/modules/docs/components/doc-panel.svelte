<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import DocSidePanel from './doc-side-panel.svelte';

	interface Props {
		open: boolean;
		isMobile: boolean;
		title: string;
		/** Shown under the title in the mobile dialog. */
		description?: string;
		children: Snippet;
	}

	let { open = $bindable(), isMobile, title, description, children }: Props = $props();
</script>

{#if isMobile}
	<Dialog.Root bind:open>
		<Dialog.Content class="flex max-h-[80dvh] flex-col gap-3">
			<Dialog.Header>
				<Dialog.Title>{title}</Dialog.Title>
				{#if description}
					<Dialog.Description>{description}</Dialog.Description>
				{/if}
			</Dialog.Header>
			<div class="min-h-0 flex-1 overflow-y-auto">
				{@render children()}
			</div>
		</Dialog.Content>
	</Dialog.Root>
{:else if open}
	<aside class="w-[clamp(320px,33%,440px)] shrink-0 border-l bg-background">
		<DocSidePanel {title} onclose={() => (open = false)}>
			{@render children()}
		</DocSidePanel>
	</aside>
{/if}