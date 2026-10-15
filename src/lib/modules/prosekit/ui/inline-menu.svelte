<script lang="ts">
import type { Editor } from 'prosekit/core'
import type { LinkAttrs } from 'prosekit/extensions/link'
import type { EditorState } from 'prosekit/pm/state'
import { useEditor, useEditorDerivedValue, useKeymap } from 'prosekit/svelte'
import { InlinePopoverPopup, InlinePopoverPositioner, InlinePopoverRoot } from 'prosekit/svelte/inline-popover'
import { toStore } from 'svelte/store'
import Button from './button.svelte';
import { useWindowSize } from '$lib/hooks/window-size.svelte';
import type { EditorExtension } from "../extensions-main"

const windowSize = useWindowSize();

const textColors = [
  { label: 'Gray', value: '#9ca3af' },
  { label: 'Brown', value: '#92400e' },
  { label: 'Orange', value: '#ea580c' },
  { label: 'Yellow', value: '#ca8a04' },
  { label: 'Green', value: '#16a34a' },
  { label: 'Blue', value: '#2563eb' },
  { label: 'Purple', value: '#9333ea' },
  { label: 'Magenta', value: '#c026d3' },
  { label: 'Red', value: '#dc2626' },
]

const backgroundColors = [
  { label: 'Gray', value: '#f3f4f6' },
  { label: 'Brown', value: '#fef3c7' },
  { label: 'Orange', value: '#ffedd5' },
  { label: 'Yellow', value: '#fef9c3' },
  { label: 'Green', value: '#d1fae5' },
  { label: 'Blue', value: '#dbeafe' },
  { label: 'Purple', value: '#e9d5ff' },
  { label: 'Pink', value: '#fce7f3' },
  { label: 'Red', value: '#fecaca' },
]

function getInlineMenuItems(editor: Editor<EditorExtension>) {
  return {
    bold: editor.commands.toggleBold
      ? {
        isActive: editor.marks.bold.isActive(),
        canExec: editor.commands.toggleBold.canExec(),
        command: () => editor.commands.toggleBold(),
      }
      : undefined,
    italic: editor.commands.toggleItalic
      ? {
        isActive: editor.marks.italic.isActive(),
        canExec: editor.commands.toggleItalic.canExec(),
        command: () => editor.commands.toggleItalic(),
      }
      : undefined,
    underline: editor.commands.toggleUnderline
      ? {
        isActive: editor.marks.underline.isActive(),
        canExec: editor.commands.toggleUnderline.canExec(),
        command: () => editor.commands.toggleUnderline(),
      }
      : undefined,
    strike: editor.commands.toggleStrike
      ? {
        isActive: editor.marks.strike.isActive(),
        canExec: editor.commands.toggleStrike.canExec(),
        command: () => editor.commands.toggleStrike(),
      }
      : undefined,
    code: editor.commands.toggleCode
      ? {
        isActive: editor.marks.code.isActive(),
        canExec: editor.commands.toggleCode.canExec(),
        command: () => editor.commands.toggleCode(),
      }
      : undefined,
    link: editor.commands.addLink
      ? {
        isActive: editor.marks.link.isActive(),
        canExec: editor.commands.addLink.canExec({ href: '' }),
        command: () => editor.commands.expandLink(),
        currentLink: getCurrentLink(editor.state) || '',
      }
      : undefined,
  }
}

function getCurrentLink(state: EditorState): string | undefined {
  const from = state.selection.$from
  const marks = from.marksAcross(from)
  if (!marks) {
    return
  }
  for (const mark of marks) {
    if (mark.type.name === 'link') {
      return (mark.attrs as LinkAttrs).href
    }
  }
}

function getTextColorState(editor: Editor<EditorExtension>) {
  return [{
    label: 'Default',
    value: 'currentColor',
    isActive: !editor.marks.textColor.isActive(),
    onClick: () => editor.commands.removeTextColor(),
  }].concat(textColors.map((color) => ({
    label: color.label,
    value: color.value,
    isActive: editor.marks.textColor.isActive({ color: color.value }),
    onClick: () => editor.commands.addTextColor({ color: color.value }),
  })))
}

function getBackgroundColorState(editor: Editor<EditorExtension>) {
  return [{
    label: 'Default',
    value: 'var(--background)',
    isActive: !editor.marks.backgroundColor.isActive(),
    onClick: () => editor.commands.removeBackgroundColor(),
  }].concat(
    backgroundColors.map((color) => ({
      label: color.label,
      value: color.value,
      isActive: editor.marks.backgroundColor.isActive({ color: color.value }),
      onClick: () => editor.commands.addBackgroundColor({ color: color.value }),
    })),
  )
}

const editor = useEditor<EditorExtension>()
const items = useEditorDerivedValue(getInlineMenuItems)
const textColorState = useEditorDerivedValue(getTextColorState)
const backgroundColorState = useEditorDerivedValue(getBackgroundColorState)

let panel = $state<'link' | 'color' | null>(null)

function togglePanel(name: 'link' | 'color') {
  panel = panel === name ? null : name
}

function handleLinkUpdate(href?: string) {
  if (href) {
    $editor.commands.addLink({ href })
  } else {
    $editor.commands.removeLink()
  }

  panel = null
  $editor.focus()
}

const keymap = $derived({
  Escape: () => {
    if (panel) {
      panel = null
      return true
    }
    return false
  },
})

useKeymap(toStore(() => keymap))
</script>

<InlinePopoverRoot
  onOpenChange={(event) => {
    if (!event.detail) panel = null
  }}
>
  <InlinePopoverPositioner placement={windowSize.isMobile ? "bottom-end" : "top"} class="block overflow-visible w-min h-min z-50 ease-out transition-transform duration-100 motion-reduce:transition-none">
    <InlinePopoverPopup
      data-testid="inline-menu-main"
      class="box-border origin-(--transform-origin) transition-[opacity,scale] transition-discrete motion-reduce:transition-none data-[state=closed]:duration-150 data-[state=closed]:opacity-0 starting:opacity-0 data-[state=closed]:scale-95 starting:scale-95 duration-40 border border-border shadow-md bg-popover text-popover-foreground relative flex flex-col max-w-[calc(100vw-1rem)] rounded-md p-1"
    >
      <!-- Toolbar -->
      <div class="flex items-center gap-1 overflow-x-auto whitespace-nowrap">
        {#if $items.bold}
          <Button
            size="icon-sm"
            pressed={$items.bold.isActive}
            disabled={!$items.bold.canExec}
            onClick={$items.bold.command}
            tooltip="Bold"
          >
            <div class="i-lucide-bold size-3.5 block"></div>
          </Button>
        {/if}
        {#if $items.italic}
          <Button
            size="icon-sm"
            pressed={$items.italic.isActive}
            disabled={!$items.italic.canExec}
            onClick={$items.italic.command}
            tooltip="Italic"
          >
            <div class="i-lucide-italic size-3.5 block"></div>
          </Button>
        {/if}
        {#if $items.underline}
          <Button
            size="icon-sm"
            pressed={$items.underline.isActive}
            disabled={!$items.underline.canExec}
            onClick={$items.underline.command}
            tooltip="Underline"
          >
            <div class="i-lucide-underline size-3.5 block"></div>
          </Button>
        {/if}
        {#if $items.strike}
          <Button
            size="icon-sm"
            pressed={$items.strike.isActive}
            disabled={!$items.strike.canExec}
            onClick={$items.strike.command}
            tooltip="Strikethrough"
          >
            <div class="i-lucide-strikethrough size-3.5 block"></div>
          </Button>
        {/if}
        {#if $items.code}
          <Button
            size="icon-sm"
            pressed={$items.code.isActive}
            disabled={!$items.code.canExec}
            onClick={$items.code.command}
            tooltip="Code"
          >
            <div class="i-lucide-code size-3.5 block"></div>
          </Button>
        {/if}
        {#if $items.link?.canExec && $items.link}
          <Button
            size="icon-sm"
            pressed={$items.link.isActive || panel === 'link'}
            onClick={() => {
              $items.link!.command()
              togglePanel('link')
            }}
            tooltip="Link"
          >
            <div class="i-lucide-link size-3.5 block"></div>
          </Button>
        {/if}
        <Button
          size="icon-sm"
          pressed={panel === 'color'}
          onClick={() => togglePanel('color')}
          tooltip="Colors"
        >
          <div class="i-lucide-palette size-3.5 block"></div>
        </Button>
      </div>

      <!-- Link panel -->
      {#if panel === 'link' && $items.link}
        <div class="mt-1 flex flex-col gap-1.5 border-t border-border pt-1.5 w-[min(17rem,calc(100vw-2rem))]">
          <form
            class="flex items-center gap-1.5"
            onsubmit={(event) => {
              event.preventDefault()
              const target = event.target as HTMLFormElement | null
              const href = target?.querySelector('input')?.value?.trim()
              handleLinkUpdate(href)
            }}
          >
            <input
              placeholder="Paste the link..."
              inputmode="url"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              enterkeyhint="done"
              value={$items.link.currentLink || ''}
              class="flex h-8 min-w-0 flex-1 rounded-md border border-input bg-background px-2.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            />
            <button
              type="submit"
              class="inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-md px-3 text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
              onmousedown={(e) => e.preventDefault()}
            >
              {$items.link.isActive ? 'Update' : 'Apply'}
            </button>
          </form>
          {#if $items.link.isActive}
            <button
              type="button"
              class="inline-flex h-8 w-full items-center justify-center whitespace-nowrap rounded-md px-3 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
              onclick={() => handleLinkUpdate()}
              onmousedown={(e) => e.preventDefault()}
            >
              Remove link
            </button>
          {/if}
        </div>
      {/if}

      <!-- Color panel -->
      {#if panel === 'color'}
        <div class="mt-1 flex flex-col gap-2 border-t border-border p-1.5 pt-2 w-[min(15rem,calc(100vw-2rem))]">
          <div class="flex flex-col gap-1.5">
            <div class="text-xs font-medium text-muted-foreground">Text color</div>
            <div class="grid grid-cols-5 gap-1">
              {#each $textColorState as color (color.label)}
                <Button
                  size="icon-sm"
                  pressed={color.isActive}
                  tooltip={`Text: ${color.label}`}
                  onClick={color.onClick}
                >
                  <span class="text-sm font-medium" style:color={color.value}>A</span>
                </Button>
              {/each}
            </div>
          </div>
          <div class="flex flex-col gap-1.5">
            <div class="text-xs font-medium text-muted-foreground">Background color</div>
            <div class="grid grid-cols-5 gap-1">
              {#each $backgroundColorState as color (color.label)}
                <Button
                  size="icon-sm"
                  pressed={color.isActive}
                  tooltip={`Background: ${color.label}`}
                  onClick={color.onClick}
                >
                  <div
                    class="size-4 rounded-sm border border-border"
                    style:background-color={color.value}
                  ></div>
                </Button>
              {/each}
            </div>
          </div>
        </div>
      {/if}
    </InlinePopoverPopup>
  </InlinePopoverPositioner>
</InlinePopoverRoot>