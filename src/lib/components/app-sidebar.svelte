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
    Check,
    X,
    LoaderCircle
  } from "lucide-svelte";
  import { page } from "$app/state";
  import { authClient } from "../modules/auth/auth-client";

  import * as Sidebar from "$lib/components/ui/sidebar/index.js";
  import * as DropdownMenu from "$lib/components/ui/dropdown-menu/index.js";
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import { tagsStore } from "$lib/modules/tags/tag-store.svelte";
  import { toast } from "svelte-sonner";
  
  type NavItem = {
    title: string;
    url: string;
    icon: any;
  };

  type TagItem = {
    id: string;
    name: string;
  };

  const { user } = $props();

  // Primary Navigation
  const mainNav: NavItem[] = [
    { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
    { title: "All Documents", url: "/documents", icon: FileText },
    { title: "Files", url: "/files", icon: Folder }
  ];

  // Tag list matching the store
  const tagsList: TagItem[] = $derived.by(() => {
    const tags = tagsStore.tags;
    const error = tagsStore.error;
    if (error) {
      toast.error(error);
      return [];
    }
    return tags;
  });

  function initials(name: string) {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }

  // UI States for inline actions
  let isCreatingTag = $state(false);
  let newTagName = $state("");

  let editingTagId = $state<string | null>(null);
  let editingTagName = $state("");

  // Loading States for round-trip feedback
  let isCreatingLoading = $state(false);
  let isRenamingLoading = $state(false);
  let deletingTagId = $state<string | null>(null);

  // Handlers for Tag Creation UI
  function startCreatingTag() {
    isCreatingTag = true;
    newTagName = "";
  }

  function cancelCreatingTag() {
    if (isCreatingLoading) return;
    isCreatingTag = false;
    newTagName = "";
  }

  async function submitCreateTag() {
    if (!newTagName.trim() || isCreatingLoading) return;

    isCreatingLoading = true;
    await handleCreateTag(newTagName.trim());
    isCreatingLoading = false;

    isCreatingTag = false;
    newTagName = "";
  }

  // Handlers for Tag Editing UI
  function startEditingTag(tag: TagItem) {
    editingTagId = tag.id;
    editingTagName = tag.name;
  }

  function cancelEditingTag() {
    if (isRenamingLoading) return;
    editingTagId = null;
    editingTagName = "";
  }

  async function submitRenameTag(tagId: string) {
    if (!editingTagName.trim() || isRenamingLoading) return;

    isRenamingLoading = true;
    await handleRenameTag(tagId, editingTagName.trim());
    isRenamingLoading = false;

    editingTagId = null;
    editingTagName = "";
  }

  // API Call Handlers
  async function handleCreateTag(name: string) {
    const data = await tagsStore.create(name);
    if (data instanceof Error) {
      toast.error(data.message);
    }
  }

  async function handleRenameTag(tagId: string, updatedTagName: string) {
    const data = await tagsStore.rename(tagId, updatedTagName);
    if (data instanceof Error) {
      toast.error(data.message);
    }
  }

  async function handleDeleteTag(tag: TagItem) {
    deletingTagId = tag.id;
    const data = await tagsStore.delete(tag.id);
    if (data instanceof Error) {
      toast.error(data.message);
    } 
    deletingTagId = null;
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
              <Sidebar.MenuButton isActive={page.url.pathname === item.url} tooltipContent={item.title}>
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

    <!-- Section 2: Tags Group -->
    <Sidebar.Group>
      <Sidebar.GroupLabel>Tags</Sidebar.GroupLabel>
      <Sidebar.GroupAction title="Create Tag" onclick={startCreatingTag} disabled={isCreatingTag}>
        <Plus class="size-4" />
        <span class="sr-only">Create Tag</span>
      </Sidebar.GroupAction>

      <Sidebar.GroupContent>
        <Sidebar.Menu>
          <!-- Inline Creation Input (Above all tags) -->
          {#if isCreatingTag}
            <Sidebar.MenuItem class="pl-2 py-1">
              <form
                onsubmit={(e) => { e.preventDefault(); submitCreateTag(); }}
                class="flex items-center gap-1.5 w-full"
              >
                <Tag class="size-4 shrink-0 text-muted-foreground" />
                <input
                  type="text"
                  bind:value={newTagName}
                  placeholder="New tag..."
                  disabled={isCreatingLoading}
                  class="h-7 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
                  onkeydown={(e) => { if (e.key === "Escape") cancelCreatingTag(); }}
                />
                <button
                  type="submit"
                  disabled={isCreatingLoading || !newTagName.trim()}
                  class="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
                  title="Save Tag"
                >
                  {#if isCreatingLoading}
                    <LoaderCircle class="size-3.5 animate-spin" />
                  {:else}
                    <Check class="size-3.5" />
                  {/if}
                </button>
                <button
                  type="button"
                  disabled={isCreatingLoading}
                  onclick={cancelCreatingTag}
                  class="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none disabled:opacity-50"
                  title="Cancel"
                >
                  <X class="size-3.5" />
                </button>
              </form>
            </Sidebar.MenuItem>
          {/if}

          {#if tagsList.length === 0 && !isCreatingTag}
            <Sidebar.MenuItem>
              <div class="px-2 py-1.5 text-sm text-muted-foreground">
                No tags created yet
              </div>
            </Sidebar.MenuItem>
          {:else}
            {#each tagsList as tag (tag.id)}
              {#if editingTagId === tag.id}
                <!-- Inline Edit Mode (Swaps tag name with Input) -->
                <Sidebar.MenuItem class="pl-2 py-1">
                  <form
                    onsubmit={(e) => { e.preventDefault(); submitRenameTag(tag.id); }}
                    class="flex items-center gap-1.5 w-full"
                  >
                    <Tag class="size-4 shrink-0 text-muted-foreground" />
                    <input
                      type="text"
                      bind:value={editingTagName}
                      disabled={isRenamingLoading}
                      class="h-7 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
                      onkeydown={(e) => { if (e.key === "Escape") cancelEditingTag(); }}
                    />
                    <button
                      type="submit"
                      disabled={isRenamingLoading || !editingTagName.trim()}
                      class="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
                      title="Save"
                    >
                      {#if isRenamingLoading}
                        <LoaderCircle class="size-3.5 animate-spin" />
                      {:else}
                        <Check class="size-3.5" />
                      {/if}
                    </button>
                    <button
                      type="button"
                      disabled={isRenamingLoading}
                      onclick={cancelEditingTag}
                      class="flex size-6 shrink-0 items-center justify-center rounded-md text-destructive hover:bg-destructive/10 disabled:pointer-events-none disabled:opacity-50"
                      title="Cancel"
                    >
                      <X class="size-3.5" />
                    </button>
                  </form>
                </Sidebar.MenuItem>
              {:else}
                <!-- Default Tag Menu Item -->
                <Sidebar.MenuItem class="group/tag {deletingTagId === tag.id ? 'opacity-60 pointer-events-none' : ''}">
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
                    <DropdownMenu.Root>
                      <DropdownMenu.Trigger>
                        {#snippet child({ props })}
                          <Sidebar.MenuAction {...props} showOnHover>
                            <Ellipsis class="size-4" />
                            <span class="sr-only">Tag options</span>
                          </Sidebar.MenuAction>
                        {/snippet}
                      </DropdownMenu.Trigger>

                      <DropdownMenu.Content
                        side="right"
                        align="start"
                        class="w-40 rounded-lg"
                      >
                        <!-- Triggers inline edit mode -->
                        <DropdownMenu.Item
                          onclick={() => startEditingTag(tag)}
                          class="cursor-pointer"
                        >
                          <Pencil class="mr-2 size-4" />
                          <span>Rename</span>
                        </DropdownMenu.Item>

                        <DropdownMenu.Separator />

                        <DropdownMenu.Item
                          onclick={() => handleDeleteTag(tag)}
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
                      alt={user?.name ?? 'User'}
                    />
                  {/if}
                  <Avatar.Fallback class="rounded-lg">{initials(user?.name ?? '')}</Avatar.Fallback>
                </Avatar.Root>
                <div class="grid flex-1 text-left text-sm leading-tight">
                  <span class="truncate font-semibold">{user?.name ?? 'User'}</span>
                  <span class="truncate text-sm text-muted-foreground">{user?.email ?? ''}</span>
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
              class="cursor-pointer text-destructive focus:bg-destructive/80 focus:text-destructive"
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