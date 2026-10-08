<script lang="ts">
  import 'prosekit/basic/style.css';
  import 'prosekit/basic/typography.css';

  import { goto } from '$app/navigation';
  import { toast } from 'svelte-sonner';

  import { createEditor } from 'prosekit/core';
  import { ProseKit } from 'prosekit/svelte';
  import { defineExtension } from '$lib/modules/prosekit/extention';
  import Toolbar from '$lib/modules/prosekit/ui/toolbar.svelte';

  import { docsStore } from '../doc-store.svelte';
  import { authState } from '$lib/modules/auth/auth-state.svelte';
  import type { DocInput, DocUpdateInput } from '../doc-types';

  import { Button } from '$lib/components/ui/button/index.js';
  import { Input } from '$lib/components/ui/input/index.js';
  import { Label } from '$lib/components/ui/label/index.js';
  import { Switch } from '$lib/components/ui/switch/index.js';
  
  import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
  import { Trash, Save, X, Ellipsis, Camera, MessageSquare, LoaderCircle } from '@lucide/svelte';
	import { resolve } from '$app/paths';

  interface Props {
    documentId?: string;
    initialTitle?: string;
    initialContent?: string;
    initialRemark?: string;
  }

  let {
    documentId = undefined,
    initialTitle = '',
    initialContent = '<p></p>',
    initialRemark = ''
  }: Props = $props();

  const isEditing = $derived(documentId !== undefined);
  const user = $derived(authState.sessionStore?.data?.user);

  // ProseKit
  const editor = createEditor({
    extension: defineExtension(),
    defaultContent: (() => initialContent)()
  });

  // Form state
  let title = $derived(initialTitle);
  let remark = $derived(initialRemark);
  let isSaving = $state(false);
  let isDeleting = $state(false);
  let createBackup = $state(true); // snapshot on by default

  function generatePreview(text: string, maxLength = 160) {
    const plain = text.replace(/\s+/g, ' ').trim();
    return plain.length > maxLength ? plain.slice(0, maxLength).trimEnd() + '…' : plain;
  }

  function handleCancel() {
    if (isEditing) goto(resolve(`/documents/${documentId}`));
    else history.back();
  }

  async function handleSave() {
    if (isSaving) return;
    if (!title.trim()) {
      toast.error('Give your document a title first.');
      return;
    }
    if (!user) {
      toast.error('You need to be signed in to save.');
      return;
    }

    isSaving = true;

    const base = {
      title: title.trim(),
      content: editor.getDocHTML(),
      preview: generatePreview(editor.view.state.doc.textContent),
      remark: remark.trim() || undefined,
      authorId: user.id
    };

    const result = isEditing
      ? await docsStore.update(createBackup, { id: documentId!, ...base } satisfies DocUpdateInput)
      : await docsStore.create(base satisfies DocInput);

    isSaving = false;

    if (result instanceof Error) {
      toast.error(result.message || "Couldn't save the document. Try again.");
      return;
    }

    toast.success(
      isEditing
        ? createBackup
          ? 'Document updated and snapshot saved'
          : 'Document updated'
        : 'Document created'
    );
    goto(resolve(`/documents/${result.id}`));
  }

  async function handleDelete() {
    if (!isEditing || isDeleting) return;
    if (!confirm("Delete this document? This can't be undone.")) return;

    isDeleting = true;
    const result = await docsStore.delete(documentId!);
    isDeleting = false;

    if (result instanceof Error) {
      toast.error(result.message || "Couldn't delete the document.");
      return;
    }

    toast.warning('Document deleted');
    goto(resolve("/dashboard"));
  }

  function handleWindowKeydown(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      handleSave();
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<!-- Fixed top bar -->
<header
  class="sticky top-0 z-50 flex h-14 w-full shrink-0 items-center justify-between border-b bg-background px-3 sm:px-4"
>
  <!-- Left: sidebar trigger & title -->
  <div class="flex min-w-0 items-center gap-2">
    
    <h1 class="truncate text-sm font-medium">
      {isEditing ? 'Edit Document' : 'New Document'}
    </h1>
  </div>

  <!-- Right: actions -->
  <div class="flex shrink-0 items-center gap-2">
    {#if isEditing}
      <!-- Desktop: inline actions -->
      <div class="hidden items-center gap-3 sm:flex">
        <label class="flex cursor-pointer select-none items-center gap-2 text-sm text-muted-foreground">
          <Switch bind:checked={createBackup} />
          <span>Save a snapshot</span>
        </label>
        <Button variant="outline" size="sm" class="gap-1.5" onclick={handleDelete} disabled={isDeleting}>
          <Trash class="h-4 w-4 text-destructive" />
          {isDeleting ? 'Deleting...' : 'Delete'}
        </Button>
      </div>

      <!-- Mobile: dropdown -->
      <div class="sm:hidden">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            {#snippet child({ props })}
              <Button {...props} variant="outline" size="icon" class="h-8 w-8">
                <Ellipsis class="h-4 w-4" />
                <span class="sr-only">Document options</span>
              </Button>
            {/snippet}
          </DropdownMenu.Trigger>
          <DropdownMenu.Content align="end" class="w-52">
            <div class="flex items-center justify-between px-3 py-2 text-sm">
              <span class="flex items-center gap-2 text-muted-foreground">
                <Camera class="h-4 w-4" />
                Snapshot
              </span>
              <Switch bind:checked={createBackup} />
            </div>
            <DropdownMenu.Separator />
            <DropdownMenu.Item
              class="gap-2 text-sm text-destructive focus:text-destructive"
              onclick={async() => {await handleDelete()}}
              disabled={isDeleting}
            >
              <Trash class="h-4 w-4" />
              {isDeleting ? 'Deleting...' : 'Delete'}
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </div>
    {/if}

    <Button variant="ghost" size="sm" class="gap-1.5" onclick={handleCancel}>
      <X class="h-4 w-4" />
      Cancel
    </Button>

    <Button size="sm" class="gap-1.5" onclick={handleSave} disabled={isSaving}>
      {#if isSaving}
        <LoaderCircle class="h-4 w-4 animate-spin" />
        Saving...
      {:else}
        <Save class="h-4 w-4" />
        Save
      {/if}
    </Button>
  </div>
</header>

<div class="mx-auto mt-6 flex w-full max-w-4xl flex-col gap-6 px-2 pb-12 md:px-4 lg:px-8">
  <!-- Title: plain text field that reads as a heading, with a placeholder -->
  <input
    type="text"
    bind:value={title}
    placeholder="Untitled document"
    aria-label="Title"
    class="w-full focus:outline-1 focus:outline-background border-0 bg-transparent p-0 text-3xl font-bold tracking-tight outline-none placeholder:text-muted-foreground/50 md:text-4xl"
  />

  <!-- Remark / change note -->
  <div class="space-y-2">
    <Label for="remark" class="flex items-center gap-1.5">
      <MessageSquare class="size-3.5 text-muted-foreground" />
      <span>Remark</span>
      <span class="text-xs font-normal text-muted-foreground">(optional revision note)</span>
    </Label>
    <Input
      id="remark"
      placeholder="e.g. Updated section 2, fixed typos, added conclusion..."
      bind:value={remark}
    />
  </div>

  <!--
    Editor card. No overflow-hidden: it would break the sticky toolbar.
    Toolbar sticks at top-14, directly under the h-14 header (z-50).
  -->
  <ProseKit {editor}>
    <div class="flex flex-col rounded-lg border bg-card shadow-xs">
      <div class="sticky top-14 z-40 rounded-t-lg border-b bg-background/95 backdrop-blur">
        <Toolbar
          className="flex flex-nowrap items-center gap-1 overflow-x-auto p-2 [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden"
        />
      </div>

      <div class="relative min-h-[380px] w-full p-6 sm:p-8">
        <div
          {@attach editor.mount}
          class="prose dark:prose-invert max-w-none min-h-[320px] outline-none [&_span[data-mention=tag]]:text-violet-500 [&_span[data-mention=user]]:text-blue-500"
        ></div>
      </div>
    </div>
  </ProseKit>
</div>