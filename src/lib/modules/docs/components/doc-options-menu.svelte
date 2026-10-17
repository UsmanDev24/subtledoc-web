<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Trash, Ellipsis, EllipsisVertical } from '@lucide/svelte';

	interface Props {
		isDeleting: boolean;
		ondelete: () => void;
		/** Vertical dots and a larger tap target, for the mobile header. */
		vertical?: boolean;
	}

	let { isDeleting, ondelete, vertical = false }: Props = $props();
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button
				{...props}
				variant="ghost"
				size="icon"
				class={vertical ? 'h-10 w-10 shrink-0' : 'h-8 w-8'}
			>
				{#if vertical}
					<EllipsisVertical class="h-5 w-5" />
				{:else}
					<Ellipsis class="h-4 w-4" />
				{/if}
				<span class="sr-only">Document options</span>
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-44">
		<DropdownMenu.Item
			class="gap-2 text-destructive focus:text-destructive"
			onclick={ondelete}
			disabled={isDeleting}
		>
			<Trash class="h-4 w-4" />
			{isDeleting ? 'Deleting...' : 'Delete'}
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>