<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Tag as TagIcon, X, ChevronDown, ChevronUp, Plus } from '@lucide/svelte';
	import { authState } from '$lib/modules/auth/auth-state.svelte';
	import { tagsStore } from '$lib/modules/tags/tag-store.svelte';
	import type { Tag } from '$lib/modules/tags/tag-types';
	import type { DocInput } from '../doc-types';

	type DocTag = NonNullable<DocInput['tags']>[number];

	interface Props {
		/** Existing tags have an id. New tags have none: the backend creates them on save. */
		tags: DocTag[];
	}

	let { tags = $bindable() }: Props = $props();

	/** Chips shown while collapsed; the rest become "and N more…". */
	const COLLAPSED_LIMIT = 3;

	let query = $state('');
	let focused = $state(false);
	let expanded = $state(false);
	let active = $state(0);

	const userId = $derived(authState.sessionStore?.data?.user?.id);

	onMount(() => tagsStore.load());

	const q = $derived(query.trim());
	const selected = $derived(new Set(tags.map((t) => t.name.toLowerCase())));

	const matches = $derived(
		q
			? tagsStore.tags
					.filter(
						(t) =>
							t.name.toLowerCase().includes(q.toLowerCase()) && !selected.has(t.name.toLowerCase())
					)
					.slice(0, 6)
			: []
	);

	// Offer "Create" only when no tag (existing or already added) has exactly this name.
	const canCreate = $derived(
		q !== '' &&
			!selected.has(q.toLowerCase()) &&
			!tagsStore.tags.some((t) => t.name.toLowerCase() === q.toLowerCase())
	);

	// One flat list so the arrow keys move through matches and the create row together.
	const options = $derived([
		...matches.map((tag) => ({ tag })),
		...(canCreate ? [{ create: q }] : [])
	] as { tag?: Tag; create?: string }[]);

	const showDropdown = $derived(focused && options.length > 0);
	const visibleTags = $derived(expanded ? tags : tags.slice(0, COLLAPSED_LIMIT));
	const hiddenCount = $derived(expanded ? 0 : Math.max(0, tags.length - COLLAPSED_LIMIT));

	function add(tag: DocTag) {
		tags = [...tags, tag];
		query = '';
		active = 0;
	}

	function choose(option: { tag?: Tag; create?: string }) {
		if (option.tag) {
			add({ id: option.tag.id, name: option.tag.name, authorId: option.tag.authorId });
		} else if (option.create && userId) {
			add({ name: option.create, authorId: userId }); // no id = new tag
		}
	}

	function remove(tag: DocTag) {
		tags = tags.filter((t) => t !== tag);
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowDown' && options.length) {
			e.preventDefault();
			active = (active + 1) % options.length;
		} else if (e.key === 'ArrowUp' && options.length) {
			e.preventDefault();
			active = (active - 1 + options.length) % options.length;
		} else if (e.key === 'Enter') {
			e.preventDefault();
			if (options[active]) choose(options[active]);
		} else if (e.key === 'Escape') {
			query = '';
		} else if (e.key === 'Backspace' && query === '' && tags.length) {
			tags = tags.slice(0, -1);
		}
	}
</script>

<div class="relative flex items-start gap-1">
	<div
		class="flex min-w-0 flex-1 items-center gap-1.5 {expanded
			? 'flex-wrap'
			: 'flex-nowrap overflow-hidden'}"
	>
		{#each visibleTags as tag (tag.id ?? tag.name)}
			<span
				class="inline-flex max-w-40 shrink-0 items-center gap-1 rounded-md bg-muted py-0.5 pr-1 pl-2 text-sm"
			>
				<TagIcon class="h-3.5 w-3.5 shrink-0 text-blue-500" />
				<span class="truncate">{tag.name}</span>
				<button
					type="button"
					class="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
					onclick={() => remove(tag)}
					aria-label="Remove tag {tag.name}"
				>
					<X class="h-3 w-3" />
				</button>
			</span>
		{/each}

		{#if hiddenCount > 0}
			<button
				type="button"
				class="shrink-0 text-sm text-muted-foreground hover:text-foreground"
				onclick={() => (expanded = true)}
			>
				and {hiddenCount} more…
			</button>
		{/if}

		<input
			type="text"
			bind:value={query}
			oninput={() => (active = 0)}
			onkeydown={handleKeydown}
			onfocus={() => (focused = true)}
			onblur={() => (focused = false)}
			placeholder="Add tags..."
			aria-label="Add tags"
			class="bare-input h-7 bg-transparent p-0 text-sm placeholder:text-muted-foreground/40 {expanded
				? 'min-w-24 flex-1'
				: 'min-w-0 flex-1'}"
		/>
	</div>

	{#if tags.length > COLLAPSED_LIMIT}
		<Button
			variant="ghost"
			size="icon"
			class="h-7 w-7 shrink-0 rounded-full"
			onclick={() => (expanded = !expanded)}
			aria-expanded={expanded}
		>
			{#if expanded}
				<ChevronUp class="h-4 w-4" />
			{:else}
				<ChevronDown class="h-4 w-4" />
			{/if}
			<span class="sr-only">{expanded ? 'Show fewer tags' : 'Show all tags'}</span>
		</Button>
	{/if}

	{#if showDropdown}
		<!-- mousedown preventDefault keeps focus in the input so a click doesn't close the list first -->
		<div
			role="listbox"
			tabindex="-1"
			class="absolute top-full left-0 z-50 mt-1 w-full max-w-xs rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
			onmousedown={(e) => e.preventDefault()}
		>
			{#each options as option, i (option.tag?.id ?? 'create')}
				<button
					type="button"
					role="option"
					aria-selected={i === active}
					class="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm {i === active
						? 'bg-accent text-accent-foreground'
						: ''}"
					onmouseenter={() => (active = i)}
					onclick={() => choose(option)}
				>
					{#if option.tag}
						<TagIcon class="h-3.5 w-3.5 shrink-0 text-blue-500" />
						<span class="truncate">{option.tag.name}</span>
					{:else}
						<Plus class="h-3.5 w-3.5 shrink-0" />
						<span class="truncate">Create tag “{option.create}”</span>
					{/if}
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	/* Same borderless input as the title (beats global base styles). */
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