<script lang="ts">
	import type { Editor } from 'prosekit/core';
	import type { TableExtension } from 'prosekit/extensions/table';
	import { useEditorDerivedValue } from 'prosekit/svelte';
	import { MenuItem, MenuPopup, MenuPositioner } from 'prosekit/svelte/menu';
	import {
		TableHandleColumnMenuRoot,
		TableHandleColumnMenuTrigger,
		TableHandleColumnPopup,
		TableHandleColumnPositioner,
		TableHandleDragPreview,
		TableHandleDropIndicator,
		TableHandleRoot,
		TableHandleRowMenuRoot,
		TableHandleRowMenuTrigger,
		TableHandleRowPopup,
		TableHandleRowPositioner
	} from 'prosekit/svelte/table-handle';
	import {
		ArrowDownToLine,
		ArrowLeftToLine,
		ArrowRightToLine,
		ArrowUpToLine,
		Eraser,
		GripHorizontal,
		GripVertical,
		Trash2
	} from 'lucide-svelte';

	function getTableHandleState(editor: Editor<TableExtension>) {
		const cmd = editor.commands;
		return {
			addTableColumnBefore: {
				canExec: cmd.addTableColumnBefore.canExec(),
				command: () => cmd.addTableColumnBefore()
			},
			addTableColumnAfter: {
				canExec: cmd.addTableColumnAfter.canExec(),
				command: () => cmd.addTableColumnAfter()
			},
			deleteCellSelection: {
				canExec: cmd.deleteCellSelection.canExec(),
				command: () => cmd.deleteCellSelection()
			},
			deleteTableColumn: {
				canExec: cmd.deleteTableColumn.canExec(),
				command: () => cmd.deleteTableColumn()
			},
			addTableRowAbove: {
				canExec: cmd.addTableRowAbove.canExec(),
				command: () => cmd.addTableRowAbove()
			},
			addTableRowBelow: {
				canExec: cmd.addTableRowBelow.canExec(),
				command: () => cmd.addTableRowBelow()
			},
			deleteTableRow: {
				canExec: cmd.deleteTableRow.canExec(),
				command: () => cmd.deleteTableRow()
			},
			deleteTable: { canExec: cmd.deleteTable.canExec(), command: () => cmd.deleteTable() }
		};
	}

	interface Props {
		dir?: 'ltr' | 'rtl';
	}

	const props: Props = $props();

	const handle = useEditorDerivedValue(getTableHandleState);

	// Shared styles
	const positioner =
		'block h-min w-min overflow-visible z-50 transition-transform duration-100 ease-out motion-reduce:transition-none';
	const popupAnimation =
		'box-border origin-(--transform-origin) transition-[opacity,scale] transition-discrete duration-100 motion-reduce:transition-none data-[state=closed]:scale-95 data-[state=closed]:opacity-0 data-[state=closed]:duration-150 starting:scale-95 starting:opacity-0';
	const trigger =
		'box-border flex items-center justify-center overflow-clip rounded-md border border-border bg-background p-0 text-muted-foreground shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground';
	const menu =
		'relative box-border flex min-w-44 max-h-100 select-none flex-col overflow-auto whitespace-nowrap rounded-md border bg-popover p-1 text-sm text-popover-foreground shadow-md outline-none';
	const itemBase =
		'relative box-border flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm whitespace-nowrap outline-hidden data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50';
	const itemNormal = 'data-highlighted:bg-accent data-highlighted:text-accent-foreground';
	const itemDanger =
		'text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive';
</script>

{#snippet item(
	label: string,
	Icon: typeof Eraser,
	action: { canExec: boolean; command: () => void },
	options: { danger?: boolean; hint?: string } = {}
)}
	{#if action.canExec}
		<MenuItem
			class="{itemBase} {options.danger ? itemDanger : itemNormal}"
			onSelect={action.command}
		>
			<Icon class="size-4 shrink-0" />
			<span class="flex-1">{label}</span>
			{#if options.hint}
				<span class="ml-4 text-xs tracking-widest text-muted-foreground">{options.hint}</span>
			{/if}
		</MenuItem>
	{/if}
{/snippet}

{#snippet separator()}
	<div class="-mx-1 my-1 h-px bg-border"></div>
{/snippet}

<TableHandleRoot>
	<TableHandleDragPreview />
	<TableHandleDropIndicator />

	<!-- Column handle (top of the column) -->
	<TableHandleColumnPositioner class={positioner}>
		<TableHandleColumnPopup class="flex translate-y-[50%] {popupAnimation}">
			<TableHandleColumnMenuRoot>
				<TableHandleColumnMenuTrigger class="h-5 w-7 {trigger}">
					<GripHorizontal class="size-4" />
				</TableHandleColumnMenuTrigger>
				<MenuPositioner class={positioner}>
					<MenuPopup class="{menu} {popupAnimation} duration-40">
						{@render item('Insert left', ArrowLeftToLine, $handle.addTableColumnBefore)}
						{@render item('Insert right', ArrowRightToLine, $handle.addTableColumnAfter)}
						{@render separator()}
						{@render item('Clear contents', Eraser, $handle.deleteCellSelection, { hint: 'Del' })}
						{@render item('Delete column', Trash2, $handle.deleteTableColumn, { danger: false })}
						{@render item('Delete table', Trash2, $handle.deleteTable, { danger: true })}
					</MenuPopup>
				</MenuPositioner>
			</TableHandleColumnMenuRoot>
		</TableHandleColumnPopup>
	</TableHandleColumnPositioner>

	<!-- Row handle (side of the row) -->
	<TableHandleRowPositioner placement={props.dir === 'rtl' ? 'right' : 'left'} class={positioner}>
		<TableHandleRowPopup class="flex ltr:translate-x-[50%] rtl:translate-x-[-50%] {popupAnimation}">
			<TableHandleRowMenuRoot>
				<TableHandleRowMenuTrigger class="h-7 w-5 {trigger}">
					<GripVertical class="size-4" />
				</TableHandleRowMenuTrigger>
				<MenuPositioner class={positioner}>
					<MenuPopup class="{menu} {popupAnimation} duration-40">
						{@render item('Insert above', ArrowUpToLine, $handle.addTableRowAbove)}
						{@render item('Insert below', ArrowDownToLine, $handle.addTableRowBelow)}
						{@render separator()}
						{@render item('Clear contents', Eraser, $handle.deleteCellSelection, { hint: 'Del' })}
						{@render item('Delete row', Trash2, $handle.deleteTableRow, { danger: true })}
						{@render item('Delete table', Trash2, $handle.deleteTable, { danger: true })}
					</MenuPopup>
				</MenuPositioner>
			</TableHandleRowMenuRoot>
		</TableHandleRowPopup>
	</TableHandleRowPositioner>
</TableHandleRoot>
