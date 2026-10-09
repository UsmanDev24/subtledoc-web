<script lang="ts">
  import {
    LayoutDashboard,
    FileText,
    Folder,
    Tag,
    ChevronsUpDown,
    LogOut,
    GalleryVerticalEnd,
    Plus,
    Ellipsis,
    Pencil,
    Trash2,
    LoaderCircle,
    CirclePlus
  } from "lucide-svelte";
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import { toast } from "svelte-sonner";
  import { authClient } from "../modules/auth/auth-client";

  import * as Sidebar from "$lib/components/ui/sidebar/index.js";
  import * as DropdownMenu from "$lib/components/ui/dropdown-menu/index.js";
  import * as AlertDialog from "$lib/components/ui/alert-dialog/index.js";
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import { tagsStore } from "$lib/modules/tags/tag-store.svelte";
  import TagInput from "./tag-input.svelte";

  type NavItem = {
    title: string;
    url: string;
    icon: any;
    /** Paths that should NOT count as this item being active (e.g. /documents/new) */
    exclude?: string[];
  };

  type TagItem = {
    id: string;
    name: string;
    /** Optional: if your store provides it, a count badge and a richer delete message appear */
    documentCount?: number;
  };

  const { user } = $props();
  const sidebar = Sidebar.useSidebar();

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------
  const mainNav: NavItem[] = [
    { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
    { title: "All Documents", url: "/documents", icon: FileText, exclude: ["/documents/new"] },
    { title: "Files", url: "/files", icon: Folder }
  ];

  function isActive(item: NavItem) {
    const path = page.url.pathname;
    if (item.exclude?.some((p) => path === p || path.startsWith(p + "/"))) return false;
    return path === item.url || path.startsWith(item.url + "/");
  }

  // ---------------------------------------------------------------------------
  // Tags: derived state stays pure; side effects live in $effect
  // ---------------------------------------------------------------------------
  const tagsList: TagItem[] = $derived(tagsStore.tags);

  $effect(() => {
    if (tagsStore.error) toast.error(tagsStore.error);
  });

  function initials(name: string) {
    const parts = (name ?? "").split(" ").filter(Boolean);
    if (parts.length === 0) return "U";
    return parts
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }

  function isDuplicate(name: string, exceptId?: string) {
    const lower = name.toLowerCase();
    return tagsList.some((t) => t.id !== exceptId && t.name.toLowerCase() === lower);
  }

  // ---------------------------------------------------------------------------
  // UI state
  // ---------------------------------------------------------------------------
  let isCreatingTag = $state(false);
  let newTagName = $state("");

  let editingTagId = $state<string | null>(null);
  let editingTagName = $state("");

  let isCreatingLoading = $state(false);
  let isRenamingLoading = $state(false);
  let deletingTagId = $state<string | null>(null);

  // Delete confirmation
  let tagPendingDelete = $state<TagItem | null>(null);
  let deleteDialogOpen = $state(false);

  // ---------------------------------------------------------------------------
  // Create
  // ---------------------------------------------------------------------------
  function startCreatingTag() {
    // The inline input is unusable in the 32px icon rail, so expand first.
    sidebar.setOpen(true);
    cancelEditingTag();
    isCreatingTag = true;
    newTagName = "";
  }

  function cancelCreatingTag() {
    if (isCreatingLoading) return;
    isCreatingTag = false;
    newTagName = "";
  }

  async function handleCreateTag(name: string): Promise<boolean> {
    const res = await tagsStore.create(name);
    if (res instanceof Error) {
      toast.error(res.message);
      return false;
    }
    return true;
  }

  async function submitCreateTag() {
    const name = newTagName.trim();
    if (!name || isCreatingLoading) return;
    if (isDuplicate(name)) {
      toast.error(`Tag "${name}" already exists`);
      return;
    }

    isCreatingLoading = true;
    const ok = await handleCreateTag(name);
    isCreatingLoading = false;

    // Stay open on failure so the user's text isn't lost.
    if (ok) cancelCreatingTag();
  }

  // ---------------------------------------------------------------------------
  // Rename
  // ---------------------------------------------------------------------------
  function startEditingTag(tag: TagItem) {
    sidebar.setOpen(true);
    cancelCreatingTag();
    editingTagId = tag.id;
    editingTagName = tag.name;
  }

  function cancelEditingTag() {
    if (isRenamingLoading) return;
    editingTagId = null;
    editingTagName = "";
  }

  async function handleRenameTag(tagId: string, name: string): Promise<boolean> {
    const res = await tagsStore.rename(tagId, name);
    if (res instanceof Error) {
      toast.error(res.message);
      return false;
    }
    return true;
  }

  async function submitRenameTag(tag: TagItem) {
    const name = editingTagName.trim();
    if (!name || isRenamingLoading) return;
    if (name === tag.name) return cancelEditingTag(); // nothing changed, skip the API call
    if (isDuplicate(name, tag.id)) {
      toast.error(`Tag "${name}" already exists`);
      return;
    }

    isRenamingLoading = true;
    const ok = await handleRenameTag(tag.id, name);
    isRenamingLoading = false;

    if (ok) cancelEditingTag();
  }

  // ---------------------------------------------------------------------------
  // Delete (with confirmation)
  // ---------------------------------------------------------------------------
  function requestDeleteTag(tag: TagItem) {
    tagPendingDelete = tag;
    deleteDialogOpen = true;
  }

  async function confirmDeleteTag() {
    const tag = tagPendingDelete;
    if (!tag) return;

    deleteDialogOpen = false;
    deletingTagId = tag.id;

    const res = await tagsStore.delete(tag.id);
    deletingTagId = null;
    tagPendingDelete = null;

    if (res instanceof Error) {
      toast.error(res.message);
      return;
    }

    // Don't leave the user on a page for a tag that no longer exists.
    if (page.url.pathname === `/tags/${tag.id}`) goto("/documents");
  }

  function deleteDescription(tag: TagItem | null) {
    if (!tag) return "";
    if (typeof tag.documentCount === "number") {
      const n = tag.documentCount;
      return `It will be removed from ${n} ${n === 1 ? "document" : "documents"}. The documents themselves won't be deleted.`;
    }
    return "It will be removed from every document that uses it. The documents themselves won't be deleted.";
  }

  async function handleSignOut() {
    await authClient.signOut();
  }
</script>

<Sidebar.Root collapsible="icon">
  <!-- Brand Header -->
  <Sidebar.Header>
    <Sidebar.Menu>
      <Sidebar.MenuItem>
        <Sidebar.MenuButton size="lg">
          {#snippet child({ props })}
            <a href="/" {...props}>
              <div
                class="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs"
              >
                <GalleryVerticalEnd class="size-4" />
              </div>
              <div class="grid flex-1 text-left text-sm leading-tight">
                <span class="truncate font-bold tracking-tight">Docs App</span>
                <span class="truncate text-sm text-muted-foreground">Encrypted Workspace</span>
              </div>
            </a>
          {/snippet}
        </Sidebar.MenuButton>
      </Sidebar.MenuItem>
    </Sidebar.Menu>
  </Sidebar.Header>

  <Sidebar.Content>
    <!-- Primary action: separate from navigation so it never reads as a "page" -->
    <Sidebar.Group class="pb-0">
      <Sidebar.GroupContent>
        <Sidebar.Menu>
          <Sidebar.MenuItem>
            <Sidebar.MenuButton
              tooltipContent="New document"
              class="bg-primary font-medium text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
            >
              {#snippet child({ props })}
                <a href="/documents/new" {...props}>
                  <CirclePlus class="size-4" />
                  <span>New document</span>
                </a>
              {/snippet}
            </Sidebar.MenuButton>
          </Sidebar.MenuItem>
        </Sidebar.Menu>
      </Sidebar.GroupContent>
    </Sidebar.Group>

    <!-- Workspace navigation -->
    <Sidebar.Group>
      <Sidebar.GroupLabel>Workspace</Sidebar.GroupLabel>
      <Sidebar.GroupContent>
        <Sidebar.Menu>
          {#each mainNav as item (item.title)}
            <Sidebar.MenuItem>
              <Sidebar.MenuButton isActive={isActive(item)} tooltipContent={item.title}>
                {#snippet child({ props })}
                  <a href={item.url} {...props}>
                    <item.icon class="size-4" />
                    <span>{item.title}</span>
                  </a>
                {/snippet}
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          {/each}
        </Sidebar.Menu>
      </Sidebar.GroupContent>
    </Sidebar.Group>

    <!-- Tags -->
    <Sidebar.Group>
      <Sidebar.GroupLabel>Tags</Sidebar.GroupLabel>
      <Sidebar.GroupAction title="Create tag" onclick={startCreatingTag} disabled={isCreatingTag}>
        <Plus class="size-4" />
        <span class="sr-only">Create tag</span>
      </Sidebar.GroupAction>

      <Sidebar.GroupContent>
        <Sidebar.Menu>
          {#if isCreatingTag}
            <Sidebar.MenuItem class="py-1 pl-2">
              <TagInput
                bind:value={newTagName}
                placeholder="New tag"
                loading={isCreatingLoading}
                onsubmit={submitCreateTag}
                oncancel={cancelCreatingTag}
              />
            </Sidebar.MenuItem>
          {/if}

          {#if tagsList.length === 0 && !isCreatingTag}
            <Sidebar.MenuItem>
              <Sidebar.MenuButton onclick={startCreatingTag} tooltipContent="Create your first tag">
                <Plus class="size-4 text-muted-foreground" />
                <span class="text-muted-foreground">Create your first tag</span>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          {:else}
            {#each tagsList as tag (tag.id)}
              {#if editingTagId === tag.id}
                <Sidebar.MenuItem class="py-1 pl-2">
                  <TagInput
                    bind:value={editingTagName}
                    placeholder="Tag name"
                    loading={isRenamingLoading}
                    onsubmit={() => submitRenameTag(tag)}
                    oncancel={cancelEditingTag}
                  />
                </Sidebar.MenuItem>
              {:else}
                <Sidebar.MenuItem class={deletingTagId === tag.id ? "pointer-events-none opacity-60" : ""}>
                  <Sidebar.MenuButton
                    isActive={page.url.pathname === `/tags/${tag.id}`}
                    tooltipContent={tag.name}
                  >
                    {#snippet child({ props })}
                      <a href={`/tags/${tag.id}`} {...props}>
                        {#if deletingTagId === tag.id}
                          <LoaderCircle class="size-4 shrink-0 animate-spin text-muted-foreground" />
                        {:else}
                          <Tag class="size-4 shrink-0 text-muted-foreground" />
                        {/if}
                        <span class="truncate">{tag.name}</span>
                      </a>
                    {/snippet}
                  </Sidebar.MenuButton>

                  {#if deletingTagId !== tag.id}
                    {#if typeof tag.documentCount === "number"}
                      <Sidebar.MenuBadge>{tag.documentCount}</Sidebar.MenuBadge>
                    {/if}

                    <DropdownMenu.Root>
                      <DropdownMenu.Trigger>
                        {#snippet child({ props })}
                          <Sidebar.MenuAction {...props} showOnHover>
                            <Ellipsis class="size-4" />
                            <span class="sr-only">Options for {tag.name}</span>
                          </Sidebar.MenuAction>
                        {/snippet}
                      </DropdownMenu.Trigger>

                      <DropdownMenu.Content side="right" align="start" class="w-40 rounded-lg">
                        <DropdownMenu.Item onclick={() => startEditingTag(tag)} class="cursor-pointer">
                          <Pencil class="mr-2 size-4" />
                          <span>Rename</span>
                        </DropdownMenu.Item>

                        <DropdownMenu.Separator />

                        <DropdownMenu.Item
                          onclick={() => requestDeleteTag(tag)}
                          class="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                        >
                          <Trash2 class="mr-2 size-4" />
                          <span>Delete tag</span>
                        </DropdownMenu.Item>
                      </DropdownMenu.Content>
                    </DropdownMenu.Root>
                  {/if}
                </Sidebar.MenuItem>
              {/if}
            {/each}
          {/if}
        </Sidebar.Menu>
      </Sidebar.GroupContent>
    </Sidebar.Group>
  </Sidebar.Content>

  <!-- User Account Footer -->
  <Sidebar.Footer>
    <Sidebar.Menu>
      <Sidebar.MenuItem>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            {#snippet child({ props })}
              <Sidebar.MenuButton
                size="lg"
                {...props}
                class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                <Avatar.Root class="size-8 rounded-lg">
                  {#if user?.avatarUrl}
                    <Avatar.Image
                      src={`${import.meta.env.VITE_API_URL}${user.avatarUrl}`}
                      alt={user?.name ?? "User"}
                    />
                  {/if}
                  <Avatar.Fallback class="rounded-lg">{initials(user?.name ?? "")}</Avatar.Fallback>
                </Avatar.Root>
                <div class="grid flex-1 text-left text-sm leading-tight">
                  <span class="truncate font-semibold">{user?.name ?? "User"}</span>
                  <span class="truncate text-sm text-muted-foreground">{user?.email ?? ""}</span>
                </div>
                <ChevronsUpDown class="ms-auto size-4" />
              </Sidebar.MenuButton>
            {/snippet}
          </DropdownMenu.Trigger>

          <DropdownMenu.Content
            side="top"
            align="end"
            class="w-(--bits-dropdown-menu-anchor-width) min-w-56 rounded-lg"
          >
            <DropdownMenu.Item
              onclick={handleSignOut}
              class="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
            >
              <LogOut class="mr-2 size-4" />
              <span>Sign out</span>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </Sidebar.MenuItem>
    </Sidebar.Menu>
  </Sidebar.Footer>

  <Sidebar.Rail />
</Sidebar.Root>

<!-- Delete confirmation (rendered outside the sidebar so it isn't clipped by it) -->
<AlertDialog.Root bind:open={deleteDialogOpen}>
  <AlertDialog.Content class="z-100">
    <AlertDialog.Header>
      <AlertDialog.Title>Delete tag "{tagPendingDelete?.name}"?</AlertDialog.Title>
      <AlertDialog.Description>
        {deleteDescription(tagPendingDelete)}
      </AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
      <AlertDialog.Action
        onclick={confirmDeleteTag}
        class="bg-destructive text-white hover:bg-destructive/90"
      >
        Delete tag
      </AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>