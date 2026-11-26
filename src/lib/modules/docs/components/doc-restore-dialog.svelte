<script lang="ts">
	import { LoaderCircle } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';

	interface Props {
		open: boolean;
		/** How to refer to the picked snapshot, e.g. `snapshot “Fixed typos”`. */
		label: string;
		restoring: boolean;
		onconfirm: () => void;
	}

	let { open = $bindable(), label, restoring, onconfirm }: Props = $props();
</script>

<AlertDialog.Root bind:open>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Restore this version?</AlertDialog.Title>
			<AlertDialog.Description>
				The document goes back to {label}. The version you have now stays in History, so you can
				return to it.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={restoring}>Cancel</AlertDialog.Cancel>
			<!-- A plain button, not AlertDialog.Action, so the dialog stays open while restoring -->
			<Button onclick={onconfirm} disabled={restoring}>
				{#if restoring}
					<LoaderCircle class="h-4 w-4 animate-spin" />
					Restoring…
				{:else}
					Restore
				{/if}
			</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>