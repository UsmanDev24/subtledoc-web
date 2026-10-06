<script lang="ts">
  import type { BasicExtension } from 'prosekit/basic';
  import type { Editor } from 'prosekit/core';
  import type { Uploader } from 'prosekit/extensions/file';
  import { useEditorDerivedValue } from 'prosekit/svelte';
  import {
    Bold,
    Code,
    Heading1,
    Heading2,
    Heading3,
    Image as ImageIcon,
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
    Undo2
  } from 'lucide-svelte';

  import ImageUploadPopover from './image-upload-popover.svelte';
  import Button from './button.svelte';

  interface Props {
    uploader?: Uploader<string>;
  }

  const props: Props = $props();
  const uploader = $derived(props.uploader);

  function getToolbarItems(editor: Editor<BasicExtension>) {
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
      insertImage: editor.commands.insertImage
        ? {
            isActive: false,
            canExec: editor.commands.insertImage.canExec()
          }
        : undefined
    };
  }

  const items = useEditorDerivedValue(getToolbarItems);
</script>

<div
  class="z-2 box-border flex flex-wrap items-center gap-1 border-t-0 border-r-0 border-b border-l-0 border-solid border-gray-200 p-2 dark:border-gray-800"
>
  {#if $items.undo}
    <Button
      pressed={$items.undo.isActive}
      disabled={!$items.undo.canExec}
      onClick={$items.undo.command}
      tooltip="Undo"
    >
      <Undo2 class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.redo}
    <Button
      pressed={$items.redo.isActive}
      disabled={!$items.redo.canExec}
      onClick={$items.redo.command}
      tooltip="Redo"
    >
      <Redo2 class="size-4 md:size-5" />
    </Button>
  {/if}

  {#if $items.bold}
    <Button
      pressed={$items.bold.isActive}
      disabled={!$items.bold.canExec}
      onClick={$items.bold.command}
      tooltip="Bold"
    >
      <Bold class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.italic}
    <Button
      pressed={$items.italic.isActive}
      disabled={!$items.italic.canExec}
      onClick={$items.italic.command}
      tooltip="Italic"
    >
      <Italic class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.underline}
    <Button
      pressed={$items.underline.isActive}
      disabled={!$items.underline.canExec}
      onClick={$items.underline.command}
      tooltip="Underline"
    >
      <Underline class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.strike}
    <Button
      pressed={$items.strike.isActive}
      disabled={!$items.strike.canExec}
      onClick={$items.strike.command}
      tooltip="Strike"
    >
      <Strikethrough class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.code}
    <Button
      pressed={$items.code.isActive}
      disabled={!$items.code.canExec}
      onClick={$items.code.command}
      tooltip="Code"
    >
      <Code class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.codeBlock}
    <Button
      pressed={$items.codeBlock.isActive}
      disabled={!$items.codeBlock.canExec}
      onClick={$items.codeBlock.command}
      tooltip="Code Block"
    >
      <SquareCode class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.heading1}
    <Button
      pressed={$items.heading1.isActive}
      disabled={!$items.heading1.canExec}
      onClick={$items.heading1.command}
      tooltip="Heading 1"
    >
      <Heading1 class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.heading2}
    <Button
      pressed={$items.heading2.isActive}
      disabled={!$items.heading2.canExec}
      onClick={$items.heading2.command}
      tooltip="Heading 2"
    >
      <Heading2 class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.heading3}
    <Button
      pressed={$items.heading3.isActive}
      disabled={!$items.heading3.canExec}
      onClick={$items.heading3.command}
      tooltip="Heading 3"
    >
      <Heading3 class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.horizontalRule}
    <Button
      pressed={$items.horizontalRule.isActive}
      disabled={!$items.horizontalRule.canExec}
      onClick={$items.horizontalRule.command}
      tooltip="Divider"
    >
      <Minus class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.blockquote}
    <Button
      pressed={$items.blockquote.isActive}
      disabled={!$items.blockquote.canExec}
      onClick={$items.blockquote.command}
      tooltip="Blockquote"
    >
      <TextQuote class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.bulletList}
    <Button
      pressed={$items.bulletList.isActive}
      disabled={!$items.bulletList.canExec}
      onClick={$items.bulletList.command}
      tooltip="Bullet List"
    >
      <List class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.orderedList}
    <Button
      pressed={$items.orderedList.isActive}
      disabled={!$items.orderedList.canExec}
      onClick={$items.orderedList.command}
      tooltip="Ordered List"
    >
      <ListOrdered class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.taskList}
    <Button
      pressed={$items.taskList.isActive}
      disabled={!$items.taskList.canExec}
      onClick={$items.taskList.command}
      tooltip="Task List"
    >
      <ListChecks class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.toggleList}
    <Button
      pressed={$items.toggleList.isActive}
      disabled={!$items.toggleList.canExec}
      onClick={$items.toggleList.command}
      tooltip="Toggle List"
    >
      <ListCollapse class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.indentList}
    <Button
      pressed={$items.indentList.isActive}
      disabled={!$items.indentList.canExec}
      onClick={$items.indentList.command}
      tooltip="Increase indentation"
    >
      <IndentIncrease class="size-4 md:size-5" />
    </Button>
  {/if}
  {#if $items.dedentList}
    <Button
      pressed={$items.dedentList.isActive}
      disabled={!$items.dedentList.canExec}
      onClick={$items.dedentList.command}
      tooltip="Decrease indentation"
    >
      <IndentDecrease class="size-4 md:size-5" />
    </Button>
  {/if}

  {#if uploader && $items.insertImage}
    <ImageUploadPopover {uploader} disabled={!$items.insertImage.canExec} tooltip="Insert Image">
      <ImageIcon class="size-4 md:size-5" />
    </ImageUploadPopover>
  {/if}
</div>