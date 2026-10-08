<script lang="ts">
  import 'prosekit/basic/style.css';
  import 'prosekit/basic/typography.css';

  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { toast } from 'svelte-sonner';

  import { createEditor } from 'prosekit/core';
  import { ProseKit } from 'prosekit/svelte';
  import { defineExtension } from '$lib/modules/prosekit/extention';
  import Toolbar from '$lib/modules/prosekit/ui/toolbar.svelte';
  import { useWindowSize } from '$lib/hooks/window-size.svelte';

  import { docsStore } from '../doc-store.svelte';
  import { authState } from '$lib/modules/auth/auth-state.svelte';
  import type { DocInput, DocUpdateInput } from '../doc-types';

  import { Button } from '$lib/components/ui/button/index.js';
  import { Input } from '$lib/components/ui/input/index.js';
  import { Label } from '$lib/components/ui/label/index.js';
  import { Switch } from '$lib/components/ui/switch/index.js';
  import * as Dialog from '$lib/components/ui/dialog/index.js';
  import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
  import { Trash, Save, X, Ellipsis, Camera, LoaderCircle } from '@lucide/svelte';

  interface Props {
    documentId?: string;
    initialTitle?: string;
    initialContent?: string;
  }

  let { documentId = undefined, initialTitle = '', initialContent = '<p></p>' }: Props = $props();

  const isEditing = $derived(documentId !== undefined);
  const user = $derived(authState.sessionStore?.data?.user);
  const windowSize = useWindowSize();

  // ProseKit
  const editor = createEditor({
    extension: defineExtension(),
    defaultContent: (() => initialContent)()
  });

  // Form state
  let title = $derived(initialTitle);
  let remark = $state(''); // a remark describes *this* save, so it always starts empty
  let createBackup = $state(true);
  let saveDialogOpen = $state(false);
  let isSaving = $state(false);
  let isDeleting = $state(false);

  const remarkRequired = $derived(createBackup);
  const canConfirm = $derived(!isSaving && (!remarkRequired || remark.trim().length > 0));

  const toolbarClass =
    'flex flex-nowrap items-center gap-1 overflow-x-auto p-1.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

  function generatePreview(text: string, maxLength = 160) {
    const plain = text.replace(/\s+/g, ' ').trim();
    return plain.length > maxLength ? plain.slice(0, maxLength).trimEnd() + '…' : plain;
  }

  function handleCancel() {
    if (isEditing) goto(resolve(`/documents/${documentId}`));
    else history.back();
  }

  /** Entry point for the Save button and Ctrl/Cmd+S. */
  function handleSaveClick() {
    if (isSaving) return;
    if (saveDialogOpen) return confirmSave();

    if (!title.trim()) {
      toast.error('Give your document a title first.');
      return;
    }
    if (!user) {
      toast.error('You need to be signed in to save.');
      return;
    }

    // New documents save straight away; edits go through the remark dialog.
    if (isEditing) saveDialogOpen = true;
    else void persist();
  }

  function confirmSave() {
    if (!canConfirm) return;
    void persist();
  }

  async function persist() {
    if (!user) return;
    isSaving = true;

    const base = {
      title: title.trim(),
      content: editor.getDocHTML(),
      preview: generatePreview(editor.view.state.doc.textContent),
      remark: isEditing ? remark.trim() || undefined : undefined,
      authorId: user.id
    };

    const result = isEditing
      ? await docsStore.update(createBackup, { id: documentId!, ...base } satisfies DocUpdateInput)
      : await docsStore.create(base satisfies DocInput);

    isSaving = false;

    if (result instanceof Error) {
      toast.error(result.message || "Couldn't save the document. Try again.");
      return; // dialog (if open) stays open so nothing typed is lost
    }

    saveDialogOpen = false;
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
    goto(resolve('/dashboard'));
  }

  function handleWindowKeydown(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      handleSaveClick();
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#snippet optionsMenu()}
  {#if isEditing}
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>
        {#snippet child({ props })}
          <Button {...props} variant="ghost" size="icon" class="h-8 w-8">
            <Ellipsis class="h-4 w-4" />
            <span class="sr-only">Document options</span>
          </Button>
        {/snippet}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" class="w-44">
        <DropdownMenu.Item
          class="gap-2 text-destructive focus:text-destructive"
          onclick={handleDelete}
          disabled={isDeleting}
        >
          <Trash class="h-4 w-4" />
          {isDeleting ? 'Deleting...' : 'Delete'}
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  {/if}
{/snippet}

{#snippet saveButton()}
  <Button size="sm" class="h-8 gap-1.5" onclick={handleSaveClick} disabled={isSaving}>
    {#if isSaving && !saveDialogOpen}
      <LoaderCircle class="h-4 w-4 animate-spin" />
      Saving...
    {:else}
      <Save class="h-4 w-4" />
      Save
    {/if}
  </Button>
{/snippet}

<!-- ───────────── Top bar ───────────── -->
<header class="sticky top-0 z-50 bg-background {windowSize.isMobile ? 'h-12 border-b' : 'h-14'}">
  {#if windowSize.isMobile}
    <!-- Mobile: [×]  status ............ [⋯] [Save] -->
    <div class="flex h-full items-center gap-1 px-2">
      <Button variant="ghost" size="icon" class="h-8 w-8" onclick={handleCancel}>
        <X class="h-4 w-4" />
        <span class="sr-only">Cancel</span>
      </Button>
      <h1 class="min-w-0 flex-1 truncate px-1 text-sm font-medium text-muted-foreground">
        {isEditing ? 'Editing…' : 'New document'}
      </h1>
      {@render optionsMenu()}
      {@render saveButton()}
    </div>
  {:else}
    <!-- Desktop: same column as the editor. [Title ........] [⋯] [Cancel] [Save] -->
    <div class="mx-auto flex h-full w-full max-w-3xl items-center gap-2 px-4 sm:px-6">
      <input
        type="text"
        bind:value={title}
        placeholder="Untitled document"
        aria-label="Title"
        class="bare-input min-w-0 flex-1 truncate bg-transparent p-0 text-xl font-semibold tracking-tight placeholder:text-muted-foreground/40"
      />
      {@render optionsMenu()}
      <Button variant="ghost" size="sm" class="h-8 shrink-0" onclick={handleCancel}>Cancel</Button>
      {@render saveButton()}
    </div>
  {/if}
</header>

<ProseKit {editor}>
  <!-- Desktop toolbar: one clean divider line under the whole top area -->
  {#if !windowSize.isMobile}
    <div class="sticky top-14 z-40 border-b bg-background">
      <div class="mx-auto w-full max-w-3xl px-4 sm:px-6">
        <div class="-mx-1.5">
          <Toolbar className={toolbarClass} />
        </div>
      </div>
    </div>
  {/if}

  <main
    class="mx-auto flex w-full max-w-3xl flex-col px-4 sm:px-6 {windowSize.isMobile
      ? 'pt-2 pb-28'
      : 'pt-2 pb-24'}"
  >
    {#if windowSize.isMobile}
      <!-- Mobile: title right under the top bar (desktop has it in the top bar) -->
      <input
        type="text"
        bind:value={title}
        placeholder="Untitled document"
        aria-label="Title"
        class="bare-input mb-4 w-full bg-transparent p-0 text-3xl font-bold tracking-tight placeholder:text-muted-foreground/40"
      />
    {/if}

    <!-- Editor: no card, no border. Clicking empty space focuses it. -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="min-h-[60vh] cursor-text" onclick={() => editor.focus()}>
      <div
        {@attach editor.mount}
        class="prose dark:prose-invert max-w-none min-h-[50vh] outline-none [&_span[data-mention=tag]]:text-violet-500 [&_span[data-mention=user]]:text-blue-500"
      ></div>
    </div>
  </main>

  <!-- Mobile toolbar: fixed to the bottom, lifted above the touch keyboard -->
  {#if windowSize.isMobile && !saveDialogOpen}
    <!-- mousedown preventDefault keeps editor focus so the keyboard stays open -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="fixed inset-x-0 z-50 border-t bg-background"
      style="bottom: {windowSize.keyboardOffset}px; padding-bottom: {windowSize.isKeyboardOpen
        ? 0
        : 'env(safe-area-inset-bottom)'};"
      onmousedown={(e) => e.preventDefault()}
    >
      <Toolbar className={toolbarClass} />
    </div>
  {/if}
</ProseKit>

<!-- ───────────── Save dialog (edits only) ───────────── -->
<Dialog.Root bind:open={saveDialogOpen}>
  <Dialog.Content class="sm:max-w-md">
    <form
      class="flex flex-col gap-5"
      onsubmit={(e) => {
        e.preventDefault();
        confirmSave();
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
        />
      </div>

      <label
        class="flex cursor-pointer select-none items-center justify-between gap-3 rounded-md border p-3"
      >
        <span class="flex items-center gap-2.5">
          <Camera class="h-4 w-4 text" />
          <span class="flex flex-col">
            <span class="text-sm font-medium">Save a snapshot</span>
            <span class="text-sm hidden lg:inline text-muted-foreground">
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
          onclick={() => (saveDialogOpen = false)}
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

<style>
  /* Borderless inputs with no focus ring. Scoped CSS beats global base styles
     (e.g. shadcn's `* { outline-ring/50 }`) that were drawing the blue outline. */
  .bare-input,
  .bare-input:hover,
  .bare-input:focus,
  .bare-input:focus-visible {
    border: 0;
    outline: none;
    box-shadow: none;
    -webkit-appearance: none;
    appearance: none;
  }
</style>