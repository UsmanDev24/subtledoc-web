<script lang="ts" module>
	export type SaveStatus = 'saved' | 'unsaved' | 'saving' | 'error';
</script>

<script lang="ts">
	import { Check, CircleAlert, LoaderCircle } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';

	interface Props {
		status: SaveStatus;
		/** Clicking the error icon tries to save again. */
		onretry?: () => void;
	}

	let { status, onretry }: Props = $props();

	const labels: Record<SaveStatus, string> = {
		saved: 'All changes saved',
		unsaved: 'Unsaved changes',
		saving: 'Saving…',
		error: "Couldn't save. Click to try again."
	};
	const label = $derived(labels[status]);
</script>

<!-- Icon only: the label is the tooltip and the accessible name. -->
<Tooltip.Provider>
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				{#if status === 'error'}
					<Button
						{...props}
						variant="ghost"
						size="icon"
						class="h-8 w-8 shrink-0 text-destructive hover:text-destructive"
						aria-label={label}
						onclick={onretry}
					>
						<CircleAlert class="h-4 w-4" />
					</Button>
				{:else}
					<span
						{...props}
						role="status"
						aria-label={label}
						class="inline-flex h-8 w-8 shrink-0 items-center justify-center text-muted-foreground"
					>
						{#if status === 'saving'}
							<LoaderCircle class="h-4 w-4 animate-spin" />
						{:else if status === 'unsaved'}
							<span class="h-2 w-2 rounded-full bg-current"></span>
						{:else}
							<Check class="h-4 w-4" />
						{/if}
					</span>
				{/if}
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content>{label}</Tooltip.Content>
	</Tooltip.Root>
</Tooltip.Provider>