<script lang="ts">
  import { Tag, Check, X, LoaderCircle } from "lucide-svelte";

  let {
    value = $bindable(""),
    placeholder = "Tag name",
    loading = false,
    maxlength = 32,
    onsubmit,
    oncancel
  }: {
    value: string;
    placeholder?: string;
    loading?: boolean;
    maxlength?: number;
    onsubmit: () => void;
    oncancel: () => void;
  } = $props();

  // Focus on mount; select existing text so a rename can be typed over immediately.
  function focusSelect(node: HTMLInputElement) {
    node.focus();
    node.select();
  }

  function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (value.trim() && !loading) onsubmit();
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      if (!loading) oncancel();
    }
  }
</script>

<form class="flex w-full items-center gap-1.5" onsubmit={handleSubmit}>
  <Tag class="size-4 shrink-0 text-muted-foreground" />

  <input
    use:focusSelect
    bind:value
    {placeholder}
    {maxlength}
    disabled={loading}
    aria-label={placeholder}
    onkeydown={handleKeydown}
    class="h-7 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
  />

  <button
    type="submit"
    aria-label="Save tag"
    title="Save"
    disabled={loading || !value.trim()}
    class="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
  >
    {#if loading}
      <LoaderCircle class="size-3.5 animate-spin" />
    {:else}
      <Check class="size-3.5" />
    {/if}
  </button>

  <button
    type="button"
    aria-label="Cancel"
    title="Cancel"
    disabled={loading}
    onclick={oncancel}
    class="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none disabled:opacity-50"
  >
    <X class="size-3.5" />
  </button>
</form>