<script lang="ts">
	import { tick } from 'svelte';
	import type { Editor } from 'prosekit/core';
	import type { Uploader } from 'prosekit/extensions/file';
	import { useEditorDerivedValue } from 'prosekit/svelte';
	import {
		AlignCenter,
		AlignJustify,
		AlignLeft,
		AlignRight,
		Bold,
		ChevronDown,
		Code,
		Ellipsis,
		Heading1,
		Heading2,
		Heading3,
		IndentDecrease,
		IndentIncrease,
		Italic,
		List,
		ListChecks,
		ListCollapse,
		ListOrdered,
		Minus,
		Redo2,
		SquareCode,
		Strikethrough,
		TextQuote,
		Underline,
		Undo2,
		Table
	} from 'lucide-svelte';

	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import UiButton from '#lib/components/ui/button/button.svelte';
	import Button from './button.svelte';
	import type { EditorExtension } from '../extensions-main';
	import type { PageSettings } from '../page-settings.svelte';
	import PageSetup from './page-setup.svelte';

	interface Props {
		uploader?: Uploader<string>;
		className?: string;
		/** When given, a page setup button is shown at the start of the toolbar. */
		page?: PageSettings;
	}

	const props: Props = $props();
	const uploader = $derived(props.uploader);

	const zoomLevels = [25, 50, 75, 100, 125, 150, 200];

	function isTextAlignActive(editor: Editor<EditorExtension>, value: string) {
		return Object.values(editor.nodes).some((node) => {
			// @ts-expect-error textAlign may not be available on every node
			return node.isActive({ textAlign: value });
		});
	}

	function getToolbarItems(editor: Editor<EditorExtension>) {
		return {
			undo: editor.commands.undo
				? {
						isActive: false,
						canExec: editor.commands.undo.canExec(),
						command: () => editor.commands.undo()
					}
				: undefined,
			redo: editor.commands.redo
				? {
						isActive: false,
						canExec: editor.commands.redo.canExec(),
						command: () => editor.commands.redo()
					}
				: undefined,
			bold: editor.commands.toggleBold
				? {
						isActive: editor.marks.bold.isActive(),
						canExec: editor.commands.toggleBold.canExec(),
						command: () => editor.commands.toggleBold()
					}
				: undefined,
			italic: editor.commands.toggleItalic
				? {
						isActive: editor.marks.italic.isActive(),
						canExec: editor.commands.toggleItalic.canExec(),
						command: () => editor.commands.toggleItalic()
					}
				: undefined,
			underline: editor.commands.toggleUnderline
				? {
						isActive: editor.marks.underline.isActive(),
						canExec: editor.commands.toggleUnderline.canExec(),
						command: () => editor.commands.toggleUnderline()
					}
				: undefined,
			strike: editor.commands.toggleStrike
				? {
						isActive: editor.marks.strike.isActive(),
						canExec: editor.commands.toggleStrike.canExec(),
						command: () => editor.commands.toggleStrike()
					}
				: undefined,
			code: editor.commands.toggleCode
				? {
						isActive: editor.marks.code.isActive(),
						canExec: editor.commands.toggleCode.canExec(),
						command: () => editor.commands.toggleCode()
					}
				: undefined,
			codeBlock: editor.commands.insertCodeBlock
				? {
						isActive: editor.nodes.codeBlock.isActive(),
						canExec: editor.commands.insertCodeBlock.canExec({ language: 'javascript' }),
						command: () => editor.commands.insertCodeBlock({ language: 'javascript' })
					}
				: undefined,
			heading1: editor.commands.toggleHeading
				? {
						isActive: editor.nodes.heading.isActive({ level: 1 }),
						canExec: editor.commands.toggleHeading.canExec({ level: 1 }),
						command: () => editor.commands.toggleHeading({ level: 1 })
					}
				: undefined,
			heading2: editor.commands.toggleHeading
				? {
						isActive: editor.nodes.heading.isActive({ level: 2 }),
						canExec: editor.commands.toggleHeading.canExec({ level: 2 }),
						command: () => editor.commands.toggleHeading({ level: 2 })
					}
				: undefined,
			heading3: editor.commands.toggleHeading
				? {
						isActive: editor.nodes.heading.isActive({ level: 3 }),
						canExec: editor.commands.toggleHeading.canExec({ level: 3 }),
						command: () => editor.commands.toggleHeading({ level: 3 })
					}
				: undefined,
			horizontalRule: editor.commands.insertHorizontalRule
				? {
						isActive: editor.nodes.horizontalRule.isActive(),
						canExec: editor.commands.insertHorizontalRule.canExec(),
						command: () => editor.commands.insertHorizontalRule()
					}
				: undefined,
			blockquote: editor.commands.toggleBlockquote
				? {
						isActive: editor.nodes.blockquote.isActive(),
						canExec: editor.commands.toggleBlockquote.canExec(),
						command: () => editor.commands.toggleBlockquote()
					}
				: undefined,
			bulletList: editor.commands.toggleList
				? {
						isActive: editor.nodes.list.isActive({ kind: 'bullet' }),
						canExec: editor.commands.toggleList.canExec({ kind: 'bullet' }),
						command: () => editor.commands.toggleList({ kind: 'bullet' })
					}
				: undefined,
			orderedList: editor.commands.toggleList
				? {
						isActive: editor.nodes.list.isActive({ kind: 'ordered' }),
						canExec: editor.commands.toggleList.canExec({ kind: 'ordered' }),
						command: () => editor.commands.toggleList({ kind: 'ordered' })
					}
				: undefined,
			taskList: editor.commands.toggleList
				? {
						isActive: editor.nodes.list.isActive({ kind: 'task' }),
						canExec: editor.commands.toggleList.canExec({ kind: 'task' }),
						command: () => editor.commands.toggleList({ kind: 'task' })
					}
				: undefined,
			toggleList: editor.commands.toggleList
				? {
						isActive: editor.nodes.list.isActive({ kind: 'toggle' }),
						canExec: editor.commands.toggleList.canExec({ kind: 'toggle' }),
						command: () => editor.commands.toggleList({ kind: 'toggle' })
					}
				: undefined,
			indentList: editor.commands.indentList
				? {
						isActive: false,
						canExec: editor.commands.indentList.canExec(),
						command: () => editor.commands.indentList()
					}
				: undefined,
			dedentList: editor.commands.dedentList
				? {
						isActive: false,
						canExec: editor.commands.dedentList.canExec(),
						command: () => editor.commands.dedentList()
					}
				: undefined,
			alignLeft: editor.commands.setTextAlign
				? {
						isActive: isTextAlignActive(editor, 'left'),
						canExec: editor.commands.setTextAlign.canExec('left'),
						command: () => editor.commands.setTextAlign('left')
					}
				: undefined,
			alignCenter: editor.commands.setTextAlign
				? {
						isActive: isTextAlignActive(editor, 'center'),
						canExec: editor.commands.setTextAlign.canExec('center'),
						command: () => editor.commands.setTextAlign('center')
					}
				: undefined,
			alignRight: editor.commands.setTextAlign
				? {
						isActive: isTextAlignActive(editor, 'right'),
						canExec: editor.commands.setTextAlign.canExec('right'),
						command: () => editor.commands.setTextAlign('right')
					}
				: undefined,
			alignJustify: editor.commands.setTextAlign
				? {
						isActive: isTextAlignActive(editor, 'justify'),
						canExec: editor.commands.setTextAlign.canExec('justify'),
						command: () => editor.commands.setTextAlign('justify')
					}
				: undefined,
			// Insert when the cursor is outside a table, remove when it is inside one.
			table: {
				isActive: editor.commands.deleteTable.canExec(),
				canExec: true,
				command: () =>
					editor.commands.deleteTable.canExec()
						? editor.commands.deleteTable()
						: editor.commands.insertTable({ row: 3, col: 3 })
			}
		};
	}

	type Key = keyof ReturnType<typeof getToolbarItems>;

	// Buttons in the order they appear. A divider is drawn between groups.
	// `activeLabel` is the tooltip used while the button is active.
	const groups: {
		items: { key: Key; label: string; activeLabel?: string; icon: typeof Undo2 }[];
	}[] = [
		{
			items: [
				{ key: 'undo', label: 'Undo', icon: Undo2 },
				{ key: 'redo', label: 'Redo', icon: Redo2 }
			]
		},
		{
			items: [
				{ key: 'heading1', label: 'Heading 1', icon: Heading1 },
				{ key: 'heading2', label: 'Heading 2', icon: Heading2 },
				{ key: 'heading3', label: 'Heading 3', icon: Heading3 }
			]
		},
		{
			items: [
				{ key: 'bold', label: 'Bold', icon: Bold },
				{ key: 'italic', label: 'Italic', icon: Italic },
				{ key: 'underline', label: 'Underline', icon: Underline },
				{ key: 'strike', label: 'Strike', icon: Strikethrough },
				{ key: 'code', label: 'Code', icon: Code }
			]
		},
		{
			items: [
				{ key: 'alignLeft', label: 'Align left', icon: AlignLeft },
				{ key: 'alignCenter', label: 'Align center', icon: AlignCenter },
				{ key: 'alignRight', label: 'Align right', icon: AlignRight },
				{ key: 'alignJustify', label: 'Justify', icon: AlignJustify }
			]
		},
		{
			items: [
				{ key: 'bulletList', label: 'Bullet List', icon: List },
				{ key: 'orderedList', label: 'Ordered List', icon: ListOrdered },
				{ key: 'taskList', label: 'Task List', icon: ListChecks },
				{ key: 'toggleList', label: 'Toggle List', icon: ListCollapse },
				{ key: 'indentList', label: 'Increase indentation', icon: IndentIncrease },
				{ key: 'dedentList', label: 'Decrease indentation', icon: IndentDecrease }
			]
		},
		{
			items: [
				{ key: 'blockquote', label: 'Blockquote', icon: TextQuote },
				{ key: 'codeBlock', label: 'Code Block', icon: SquareCode },
				{ key: 'table', label: 'Insert Table', activeLabel: 'Remove Table', icon: Table },
				{ key: 'horizontalRule', label: 'Divider', icon: Minus }
			]
		}
	];

	const items = useEditorDerivedValue(getToolbarItems);

	// The two dropdown groups always stay in the row. Only plain buttons can move to the "..." menu.
	const menuKeys: Key[] = ['heading1', 'alignLeft'];
	const flat = groups.filter((g) => !menuKeys.includes(g.items[0].key)).flatMap((g) => g.items);

	const MORE_BUTTON_WIDTH = 40;

	let container = $state<HTMLElement>();
	// Index (in `flat`) of the first button that doesn't fit. Infinity means everything fits.
	let hiddenFrom = $state(Infinity);

	async function measure() {
		if (!container) return;
		// Show everything first, then see what doesn't fit. This all happens before the browser paints.
		hiddenFrom = Infinity;
		await tick();
		if (container.scrollWidth <= container.clientWidth) return;

		const limit = container.getBoundingClientRect().right - MORE_BUTTON_WIDTH;
		for (const node of container.querySelectorAll<HTMLElement>('[data-index]')) {
			if (node.getBoundingClientRect().right > limit) {
				hiddenFrom = Number(node.dataset.index);
				return;
			}
		}
	}

	// Runs once on mount and again whenever the toolbar changes width.
	$effect(() => {
		if (!container) return;
		const observer = new ResizeObserver(measure);
		observer.observe(container);
		return () => observer.disconnect();
	});
</script>

<div bind:this={container} class={props.className}>
	{#if props.page}
		{@const page = props.page}
		<PageSetup {page} />
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props: triggerProps })}
					<UiButton
						{...triggerProps}
						variant="ghost"
						size="sm"
						class="w-20 shrink-0 justify-between px-2 font-normal"
						aria-label="Zoom"
					>
						{page.zoom}%
						<ChevronDown class="size-4 opacity-60" />
					</UiButton>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="start">
				{#each zoomLevels as level (level)}
					<DropdownMenu.Item
						class={page.zoom === level ? 'bg-accent' : ''}
						onSelect={() => (page.zoom = level)}
					>
						{level}%
					</DropdownMenu.Item>
				{/each}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
		<div class="mx-1 h-5 w-px shrink-0 bg-border"></div>
	{/if}

	{#each groups as group, i}
		{#if i > 0 && flat.indexOf(group.items[0]) < hiddenFrom}
			<div class="mx-1 h-5 w-px shrink-0 bg-border"></div>
		{/if}
		{#if group.items[0].key === 'heading1' && $items.heading1}
			{@const active = group.items.find((item) => $items[item.key]?.isActive)}
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props: triggerProps })}
						<UiButton
							{...triggerProps}
							variant="ghost"
							size="sm"
							class="w-28 shrink-0 justify-between px-2 font-normal"
						>
							{active?.label ?? 'Normal text'}
							<ChevronDown class="size-4 opacity-60" />
						</UiButton>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="start">
					<!-- Toggling the active heading again turns it back into a paragraph -->
					<DropdownMenu.Item
						class={active ? '' : 'bg-accent'}
						disabled={!active}
						onSelect={() => active && $items[active.key]?.command()}
					>
						Normal text
					</DropdownMenu.Item>
					{#each group.items as item (item.key)}
						{@const state = $items[item.key]}
						{#if state}
							<DropdownMenu.Item
								class={state.isActive ? 'bg-accent' : ''}
								disabled={!state.canExec}
								onSelect={state.command}
							>
								{item.label}
							</DropdownMenu.Item>
						{/if}
					{/each}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		{:else if group.items[0].key === 'alignLeft' && $items.alignLeft}
			{@const current = group.items.find((item) => $items[item.key]?.isActive) ?? group.items[0]}
			{@const CurrentIcon = current.icon}
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props: triggerProps })}
						<UiButton
							{...triggerProps}
							variant="ghost"
							size="sm"
							class="shrink-0 gap-1 px-2"
							aria-label="Text alignment"
						>
							<CurrentIcon class="size-4" />
							<ChevronDown class="size-4 opacity-60" />
						</UiButton>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="start">
					{#each group.items as item (item.key)}
						{@const state = $items[item.key]}
						{#if state}
							<DropdownMenu.Item
								class={state.isActive ? 'bg-accent' : ''}
								disabled={!state.canExec}
								onSelect={state.command}
							>
								<item.icon class="size-4" />
								{item.label}
							</DropdownMenu.Item>
						{/if}
					{/each}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		{:else}
			{#each group.items as item (item.key)}
				{@const state = $items[item.key]}
				{@const index = flat.indexOf(item)}
				{#if state && index < hiddenFrom}
					<div data-index={index}>
						<Button
							pressed={state.isActive}
							disabled={!state.canExec}
							onClick={state.command}
							tooltip={state.isActive && item.activeLabel ? item.activeLabel : item.label}
						>
							<item.icon class="size-4" />
						</Button>
					</div>
				{/if}
			{/each}
		{/if}
	{/each}

	<!-- Buttons that didn't fit end up here -->
	{#if hiddenFrom !== Infinity}
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props: triggerProps })}
					<UiButton
						{...triggerProps}
						variant="ghost"
						size="icon"
						class="shrink-0"
						aria-label="More tools"
					>
						<Ellipsis class="size-4" />
					</UiButton>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end">
				{#each flat.slice(hiddenFrom) as item (item.key)}
					{@const state = $items[item.key]}
					{#if state}
						<DropdownMenu.Item
							class={state.isActive ? 'bg-accent' : ''}
							disabled={!state.canExec}
							onSelect={state.command}
						>
							<item.icon class="size-4" />
							{state.isActive && item.activeLabel ? item.activeLabel : item.label}
						</DropdownMenu.Item>
					{/if}
				{/each}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	{/if}
</div>