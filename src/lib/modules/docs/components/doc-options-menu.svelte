<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Trash, Ellipsis } from '@lucide/svelte';

	interface Props {
		isDeleting: boolean;
		ondelete: () => void;
	}

	let { isDeleting, ondelete }: Props = $props();
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="ghost" size="icon" class="h-8 w-8">
				<Ellipsis class="h-4 w-4" />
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