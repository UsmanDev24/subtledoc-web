<script lang="ts">
import type { BasicExtension } from 'prosekit/basic'
import type { Editor } from 'prosekit/core'
import type { LinkAttrs } from 'prosekit/extensions/link'
import type { EditorState } from 'prosekit/pm/state'
import { useEditor, useEditorDerivedValue } from 'prosekit/svelte'
import { InlinePopoverPopup, InlinePopoverPositioner, InlinePopoverRoot } from 'prosekit/svelte/inline-popover'
import Button from './button.svelte';
import { useWindowSize } from '$lib/hooks/window-size.svelte';
const windowSize = useWindowSize();

function getInlineMenuItems(editor: Editor<BasicExtension>) {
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

const editor = useEditor<BasicExtension>()
const items = useEditorDerivedValue(getInlineMenuItems)

let linkMenuOpen = $state(false)
function toggleLinkMenuOpen() {
  linkMenuOpen = !linkMenuOpen
}

function handleLinkUpdate(href?: string) {
  if (href) {
    $editor.commands.addLink({ href })
  } else {
    $editor.commands.removeLink()
  }

  linkMenuOpen = false
  $editor.focus()
}
</script>

<InlinePopoverRoot
  onOpenChange={(event) => {
    if (!event.detail) linkMenuOpen = false
  }}
>
  <InlinePopoverPositioner placement={windowSize.isMobile?"bottom-end": "top"}  class="block overflow-visible w-min h-min z-50 ease-out transition-transform duration-100 motion-reduce:transition-none">
    <InlinePopoverPopup
      data-testid="inline-menu-main"
      class="box-border origin-(--transform-origin) transition-[opacity,scale] transition-discrete motion-reduce:transition-none data-[state=closed]:duration-150 data-[state=closed]:opacity-0 starting:opacity-0 data-[state=closed]:scale-95 starting:scale-95 duration-40 border border-gray-200 dark:border-gray-800 shadow-lg bg-[canvas] relative flex min-w-24 space-x-1 overflow-auto whitespace-nowrap rounded-lg p-1"
    >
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
          pressed={$items.link.isActive}
          onClick={() => {
            $items.link!.command()
            toggleLinkMenuOpen()
          }}
          tooltip="Link"
        >
          <div class="i-lucide-link size-3.5 block"></div>
        </Button>
      {/if}
    </InlinePopoverPopup>
  </InlinePopoverPositioner>
</InlinePopoverRoot>

<InlinePopoverRoot
  defaultOpen={false}
  open={linkMenuOpen}
  onOpenChange={(event) => {
    linkMenuOpen = event.detail
  }}
>
  <InlinePopoverPositioner placement="bottom" class="block overflow-visible w-min h-min z-50 ease-out transition-transform duration-100 motion-reduce:transition-none">
    <InlinePopoverPopup
      data-testid="inline-menu-link"
      class="box-border origin-(--transform-origin) transition-[opacity,scale] transition-discrete motion-reduce:transition-none data-[state=closed]:duration-150 data-[state=closed]:opacity-0 starting:opacity-0 data-[state=closed]:scale-95 starting:scale-95 duration-40 border border-border shadow-md bg-popover text-popover-foreground relative flex flex-col w-[min(17rem,calc(100vw-2rem))] rounded-md p-1.5 gap-y-1.5 items-stretch"
    >
      {#if linkMenuOpen && $items.link}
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
      {/if}
      {#if $items.link?.isActive}
        <button
          type="button"
          class="inline-flex h-8 w-full items-center justify-center whitespace-nowrap rounded-md px-3 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
          onclick={() => handleLinkUpdate()}
          onmousedown={(e) => e.preventDefault()}
        >
          Remove link
        </button>
      {/if}
    </InlinePopoverPopup>
  </InlinePopoverPositioner>
</InlinePopoverRoot>