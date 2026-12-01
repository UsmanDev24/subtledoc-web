<script lang="ts">
	import { FileText, ScrollText } from 'lucide-svelte';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import UiButton from '#lib/components/ui/button/button.svelte';
	import { PAPER_SIZES, type PageSettings, type Orientation, type PaperSize } from '../page-settings.svelte';

	let { page }: { page: PageSettings } = $props();

	type Option = { value: string; label: string };

	const paperOptions: Option[] = Object.keys(PAPER_SIZES).map((size) => ({
		value: size,
		label: size === 'letter' ? 'Letter' : size
	}));
	const orientationOptions: Option[] = [
		{ value: 'portrait', label: 'Portrait' },
		{ value: 'landscape', label: 'Landscape' }
	];
	const marginOptions: Option[] = [
		{ value: '30', label: 'Narrow' },
		{ value: '70', label: 'Normal' },
		{ value: '120', label: 'Wide' }
	];
</script>

{#snippet field(label: string, options: Option[], value: string, onchange: (value: string) => void)}
	<span>{label}</span>
	<Select.Root type="single" {value} onValueChange={onchange}>
		<Select.Trigger class="w-full" aria-label={label}>
			{options.find((option) => option.value === value)?.label}
		</Select.Trigger>
		<Select.Content>
			{#each options as option (option.value)}
				<Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
			{/each}
		</Select.Content>
	</Select.Root>
{/snippet}

<Popover.Root>
	<Popover.Trigger>
		{#snippet child({ props: triggerProps })}
			<UiButton
				{...triggerProps}
				variant={page.enabled ? 'default' : 'ghost'}
				size="icon"
				class="shrink-0"
				aria-label="Page layout"
				title="Page layout"
			>
				<FileText class="size-4" />
			</UiButton>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content align="start" class="w-72">
		<Tabs.Root
			value={page.enabled ? 'pages' : 'continuous'}
			onValueChange={(value) => (page.enabled = value === 'pages')}
		>
			<Tabs.List class="grid w-full grid-cols-2">
				<Tabs.Trigger value="continuous">
					<ScrollText class="size-4" />
					Continuous
				</Tabs.Trigger>
				<Tabs.Trigger value="pages">
					<FileText class="size-4" />
					Pages
				</Tabs.Trigger>
			</Tabs.List>

			<Tabs.Content value="continuous" class="pt-3">
				<p class="text-sm text-muted-foreground">
					One long page. Switch to Pages to choose a paper size and margins.
				</p>
			</Tabs.Content>

			<Tabs.Content value="pages" class="pt-3">
				<div class="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-3 text-sm">
					{@render field(
						'Paper size',
						paperOptions,
						page.paperSize,
						(value) => (page.paperSize = value as PaperSize)
					)}
					{@render field(
						'Orientation',
						orientationOptions,
						page.orientation,
						(value) => (page.orientation = value as Orientation)
					)}
					{@render field(
						'Margin',
						marginOptions,
						String(page.margin),
						(value) => (page.margin = Number(value))
					)}
				</div>
			</Tabs.Content>
		</Tabs.Root>
	</Popover.Content>
</Popover.Root>