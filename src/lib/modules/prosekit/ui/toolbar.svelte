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
		Pilcrow,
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
		/** Not used yet. */
		uploader?: Uploader<string>;
		className?: string;
		/** When given, the page layout button and the zoom dropdown are shown. */
		page?: PageSettings;
	}

	let { className, page, uploader }: Props = $props();

	// ───────────── What every toolbar item can do ─────────────
	// Each item has the same three things: isActive, canExec and command.
	// An item is undefined when its extension is not loaded, so it is not shown.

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

	const items = useEditorDerivedValue(getToolbarItems);

	// ───────────── What is shown, left to right ─────────────

	type Key = keyof ReturnType<typeof getToolbarItems>;
	type Tool = {
		key: Key;
		label: string;
		icon: typeof Undo2;
		/** Tooltip while the button is active (for example "Remove Table"). */
		activeLabel?: string;
	};

	const history: Tool[] = [
		{ key: 'undo', label: 'Undo', icon: Undo2 },
		{ key: 'redo', label: 'Redo', icon: Redo2 }
	];

	const headings: Tool[] = [
		{ key: 'heading1', label: 'Heading 1', icon: Heading1 },
		{ key: 'heading2', label: 'Heading 2', icon: Heading2 },
		{ key: 'heading3', label: 'Heading 3', icon: Heading3 }
	];

	const marks: Tool[] = [
		{ key: 'bold', label: 'Bold', icon: Bold },
		{ key: 'italic', label: 'Italic', icon: Italic },
		{ key: 'underline', label: 'Underline', icon: Underline },
		{ key: 'strike', label: 'Strike', icon: Strikethrough },
		{ key: 'code', label: 'Code', icon: Code }
	];

	const aligns: Tool[] = [
		{ key: 'alignLeft', label: 'Align left', icon: AlignLeft },
		{ key: 'alignCenter', label: 'Align center', icon: AlignCenter },
		{ key: 'alignRight', label: 'Align right', icon: AlignRight },
		{ key: 'alignJustify', label: 'Justify', icon: AlignJustify }
	];

	// Everything above is always visible.
	// These are the only tools that move into the "..." menu when there is not enough room.
	// The ones at the end move first.
	const tools: Tool[] = [
		{ key: 'bulletList', label: 'Bullet List', icon: List },
		{ key: 'orderedList', label: 'Ordered List', icon: ListOrdered },
		{ key: 'taskList', label: 'Task List', icon: ListChecks },
		{ key: 'toggleList', label: 'Toggle List', icon: ListCollapse },
		{ key: 'indentList', label: 'Increase indentation', icon: IndentIncrease },
		{ key: 'dedentList', label: 'Decrease indentation', icon: IndentDecrease },
		{ key: 'blockquote', label: 'Blockquote', icon: TextQuote },
		{ key: 'codeBlock', label: 'Code Block', icon: SquareCode },
		{ key: 'table', label: 'Insert Table', activeLabel: 'Remove Table', icon: Table },
		{ key: 'horizontalRule', label: 'Divider', icon: Minus }
	];

	const zoomLevels = [25, 50, 75, 100, 125, 150, 200];

	// The heading that is active right now (none means normal text)
	const currentHeading = $derived(headings.find((heading) => $items[heading.key]?.isActive));
	// The alignment that is active right now (left if nothing says otherwise)
	const currentAlign = $derived(aligns.find((align) => $items[align.key]?.isActive) ?? aligns[0]);

	// ───────────── Moving tools into the "..." menu ─────────────

	// Tools whose extension is loaded
	const availableTools = $derived(tools.filter((tool) => $items[tool.key]));

	// How many of them are shown in the row. The rest are in the "..." menu.
	let visibleCount = $state(Infinity);
	const visibleTools = $derived(availableTools.slice(0, visibleCount));
	const hiddenTools = $derived(availableTools.slice(visibleCount));

	let container = $state<HTMLElement>();

	// Show every tool, then hide them one by one from the end until the row fits.
	// This happens before the browser paints, so nothing flickers.
	async function fitTools() {
		if (!container) return;
		visibleCount = availableTools.length;
		await tick();
		while (container.scrollWidth > container.clientWidth && visibleCount > 0) {
			visibleCount -= 1;
			await tick();
		}
	}

	// Fit once at the start, and again every time the toolbar changes width.
	$effect(() => {
		if (!container) return;
		const observer = new ResizeObserver(fitTools);
		observer.observe(container);
		return () => observer.disconnect();
	});
</script>

{#snippet divider()}
	<div class="mx-1 h-5 w-px shrink-0 bg-border"></div>
{/snippet}

{#snippet menuItem(item: Tool)}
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
{/snippet}

<!-- One toolbar button -->
{#snippet tool(item: Tool)}
	{@const state = $items[item.key]}
	{#if state}
		<Button
			pressed={state.isActive}
			disabled={!state.canExec}
			onClick={state.command}
			tooltip={state.isActive && item.activeLabel ? item.activeLabel : item.label}
		>
			<item.icon class="size-4" />
		</Button>
	{/if}
{/snippet}

<div bind:this={container} class={className}>
	<!-- Page layout and zoom -->
	{#if page}
		<PageSetup {page} />
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<UiButton
						{...props}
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
		{@render divider()}
	{/if}

	<!-- Undo and redo -->
	{#each history as item (item.key)}
		{@render tool(item)}
	{/each}
	{@render divider()}

	<!-- Text style: normal text or a heading. Choosing the active heading again turns it off. -->
	{#if $items.heading1}
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<UiButton
						{...props}
						variant="ghost"
						size="sm"
						class="w-28 shrink-0 justify-between px-2 font-normal"
						aria-label="Text style"
					>
						{currentHeading?.label ?? 'Normal text'}
						<ChevronDown class="size-4 opacity-60" />
					</UiButton>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="start">
				<DropdownMenu.Item
					class={currentHeading ? '' : 'bg-accent'}
					disabled={!currentHeading}
					onSelect={() => currentHeading && $items[currentHeading.key]?.command()}
				>
					<Pilcrow class="size-4" />
					Normal text
				</DropdownMenu.Item>
				{#each headings as item (item.key)}
					{@render menuItem(item)}
				{/each}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
		{@render divider()}
	{/if}

	<!-- Bold, italic, underline, strike, code -->
	{#each marks as item (item.key)}
		{@render tool(item)}
	{/each}
	{@render divider()}

	<!-- Text alignment: the trigger shows the current one -->
	{#if $items.alignLeft}
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<UiButton
						{...props}
						variant="ghost"
						size="sm"
						class="shrink-0 gap-1 px-2"
						aria-label="Text alignment"
					>
						<currentAlign.icon class="size-4" />
						<ChevronDown class="size-4 opacity-60" />
					</UiButton>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="start">
				{#each aligns as align (align.key)}
					{@const state = $items[align.key]}
					{#if state}
						<DropdownMenu.Item
							class={state.isActive ? 'bg-accent' : ''}
							disabled={!state.canExec}
							onSelect={state.command}
						>
							<align.icon class="size-4" />
							{align.label}
						</DropdownMenu.Item>
					{/if}
				{/each}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
		{@render divider()}
	{/if}

	<!-- Lists, blockquote, code block, table, divider: the ones that fit -->
	{#each visibleTools as item (item.key)}
		{@render tool(item)}
	{/each}

	<!-- The ones that did not fit -->
	{#if hiddenTools.length > 0}
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<UiButton {...props} variant="ghost" size="icon" class="shrink-0" aria-label="More tools">
						<Ellipsis class="size-4" />
					</UiButton>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end">
				{#each hiddenTools as item (item.key)}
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
