<script lang="ts">
	import type { Uploader } from 'prosekit/extensions/file';
	import { useEditor } from 'prosekit/svelte';
	import { ChevronDown, ImagePlus, Upload } from 'lucide-svelte';

	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import UiButton from '#lib/components/ui/button/button.svelte';
	import type { EditorExtension } from '../extensions-main';

	interface Props {
		uploader?: Uploader<string>;
	}

	const props: Props = $props();
	const editor = useEditor<EditorExtension>();

	let fileInput = $state<HTMLInputElement>();

	function uploadImage(input: HTMLInputElement) {
		const file = input.files?.[0];
		if (!file || !props.uploader) return;
		$editor.commands.uploadImage({ file, uploader: props.uploader });
		// Lets the same file be picked again
		input.value = '';
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props: triggerProps })}
			<UiButton
				{...triggerProps}
				variant="ghost"
				size="sm"
				class="shrink-0 gap-1 px-2"
				aria-label="Insert image"
			>
				<ImagePlus class="size-4" />
				<ChevronDown class="size-4 opacity-60" />
			</UiButton>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start">
		<DropdownMenu.Item disabled={!props.uploader} onSelect={() => fileInput?.click()}>
			<Upload class="size-4" />
			Upload image
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>

<!-- Outside the menu, so it still exists after the menu closes -->
<input
	bind:this={fileInput}
	type="file"
	accept="image/*"
	class="hidden"
	onchange={(e) => uploadImage(e.currentTarget)}
/>