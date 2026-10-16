<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Save, Camera, LoaderCircle } from '@lucide/svelte';

	interface Props {
		open: boolean;
		remark: string;
		createBackup: boolean;
		isSaving: boolean;
		canConfirm: boolean;
		remarkRequired: boolean;
		onconfirm: () => void;
	}

	let {
		open = $bindable(),
		remark = $bindable(),
		createBackup = $bindable(),
		isSaving,
		canConfirm,
		remarkRequired,
		onconfirm
	}: Props = $props();
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<form
			class="flex flex-col gap-5"
			onsubmit={(e) => {
				e.preventDefault();
				onconfirm();
			}}
		>
			<Dialog.Header>
				<Dialog.Title>Save changes</Dialog.Title>
				<Dialog.Description>Describe what changed in this revision.</Dialog.Description>
			</Dialog.Header>

			<div class="space-y-2">
				<Label for="remark" class="flex items-center gap-1.5">
					Remark
					<span class="text-xs font-normal text-muted-foreground">
						{remarkRequired ? '(required)' : '(optional)'}
					</span>
				</Label>
				<Input
					id="remark"
					bind:value={remark}
					placeholder="e.g. Updated section 2, fixed typos…"
					autocomplete="off"
					class="text-base md:text-sm"
				/>
			</div>

			<label
				class="flex cursor-pointer items-center justify-between gap-3 rounded-md border p-3 select-none"
			>
				<span class="flex items-center gap-2.5">
					<Camera class="h-4 w-4" />
					<span class="flex flex-col">
						<span class="text-sm font-medium">Save a snapshot</span>
						<span class="hidden text-sm text-muted-foreground lg:inline">
							Keeps this version in the history.
						</span>
					</span>
				</span>
				<Switch bind:checked={createBackup} />
			</label>

			<Dialog.Footer class="gap-2 sm:gap-0">
				<Button
					type="button"
					variant="ghost"
					onclick={() => (open = false)}
					disabled={isSaving}
				>
					Cancel
				</Button>
				<Button type="submit" class="gap-1.5" disabled={!canConfirm}>
					{#if isSaving}
						<LoaderCircle class="h-4 w-4 animate-spin" />
						Saving...
					{:else}
						<Save class="h-4 w-4" />
						Save
					{/if}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>