<script lang="ts" module>
	import type { NodeJSON } from 'prosekit/core';

	/** A snapshot the user picked, with its content already loaded and parsed. */
	export type PickedSnap = {
		id: string;
		/** Shown as the version's name: its remark, or its date when it has none. */
		name: string;
		/** How to refer to it in messages, e.g. `snapshot “Fixed typos”`. */
		label: string;
		doc: NodeJSON;
		/** The document's title when the snapshot was taken. */
		title: string;
		/** The version just before it (to show what changed), or null for the oldest one. */
		before: { doc: NodeJSON; title: string } | null;
	};
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { LoaderCircle } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { docsStore } from '../doc-store.svelte';
	import type { DocSnapPreview } from '../doc-types';

	interface Props {
		docId: string;
		/** Highlights the snapshot currently being shown. */
		selectedId?: string | null;
		/** Who made the snapshots. Only the owner edits for now, so this is one name. */
		author?: string;
		onpick: (snap: PickedSnap) => void;
	}

	let { docId, selectedId = null, author = '', onpick }: Props = $props();

	type DayGroup = { key: string; label: string; snaps: DocSnapPreview[] };

	type View =
		| { status: 'loading' }
		| { status: 'error' }
		// `snaps` is newest first, so the snapshot after one in the list is the one before it in time.
		| { status: 'ready'; snaps: DocSnapPreview[]; groups: DayGroup[] };

	let view = $state.raw<View>({ status: 'loading' });
	let pendingId = $state<string | null>(null);
	let requestId = 0;

	function formatDateTime(iso: string) {
		return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	}

	function startOfDay(date: Date) {
		return new Date(date.getFullYear(), date.getMonth(), date.getDate());
	}

	/** "Today", "Yesterday", or a short date (with the year only when it isn't this year). */
	function dayLabel(date: Date) {
		const now = new Date();
		const days = Math.round((+startOfDay(now) - +startOfDay(date)) / 86_400_000);
		if (days === 0) return 'Today';
		if (days === 1) return 'Yesterday';
		return date.toLocaleDateString(undefined, {
			weekday: 'short',
			month: 'short',
			day: 'numeric',
			year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric'
		});
	}

	/** One group per calendar day (in the user's timezone). Expects the list newest first. */
	function groupByDay(sorted: DocSnapPreview[]): DayGroup[] {
		const groups: DayGroup[] = [];

		for (const snap of sorted) {
			const date = new Date(snap.createdAt);
			const key = startOfDay(date).toISOString();
			const last = groups.at(-1);
			if (last && last.key === key) last.snaps.push(snap);
			else groups.push({ key, label: dayLabel(date), snaps: [snap] });
		}
		return groups;
	}

	async function load(id: string) {
		const current = ++requestId;
		view = { status: 'loading' };

		const result = await docsStore.getDocSnaps(id);
		if (current !== requestId) return; // a newer load started; ignore this one

		if (result instanceof Error) {
			view = { status: 'error' };
			return;
		}
		const snaps = [...result].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
		view = { status: 'ready', snaps, groups: groupByDay(snaps) };
	}

	// The store sets its own state while loading, so the call must not be tracked
	// (it would re-run this effect) and must not happen inside a $derived.
	$effect(() => {
		const id = docId;
		untrack(() => void load(id));
	});

	/** The content of one snapshot, or null (with a message) if it can't be loaded. */
	async function loadSnap(id: string) {
		const result = await docsStore.getSnap(docId, id);
		if (result instanceof Error) {
			toast.error(result.message || "Couldn't load this snapshot.");
			return null;
		}
		try {
			const snap = { doc: JSON.parse(result.content) as NodeJSON, title: result.title };
			return snap;
		} catch {
			toast.error("This snapshot's content is invalid.");
			return null;
		}
	}

	async function pick(snap: DocSnapPreview) {
		if (pendingId || view.status !== 'ready') return;
		const older = view.snaps[view.snaps.indexOf(snap) + 1];

		pendingId = snap.id;
		const [content, before] = await Promise.all([
			loadSnap(snap.id),
			older ? loadSnap(older.id) : null
		]);
		pendingId = null;
		if (!content || (older && !before)) return;

		const remark = snap.remark?.trim();
		const date = formatDateTime(snap.createdAt);
		onpick({
			id: snap.id,
			name: remark || date,
			label: remark ? `snapshot “${remark}”` : `the snapshot from ${date}`,
			doc: content.doc,
			title: content.title,
			before
		});
	}
</script>

{#if view.status === 'loading'}
	<div class="flex justify-center py-10 text-muted-foreground">
		<LoaderCircle class="h-4 w-4 animate-spin" />
	</div>
{:else if view.status === 'error'}
	<div class="py-10 text-center text-sm text-muted-foreground">
		<p>Couldn't load the history.</p>
		<Button variant="ghost" size="sm" class="mt-2" onclick={() => load(docId)}>Try again</Button>
	</div>
{:else if view.snaps.length === 0}
	<p class="py-6 text-center text-sm text-muted-foreground">No snapshots yet.</p>
{:else}
	{#each view.groups as group (group.key)}
		<section>
			<h3 class="px-4 pt-4 pb-1 text-sm font-medium text-muted-foreground">{group.label}</h3>
			<ul class="flex flex-col gap-1">
				{#each group.snaps as snap (snap.id)}
					{const remark = $derived(snap.remark?.trim())}
					<li>
						<button
							type="button"
							class="flex w-full flex-col gap-0.5 rounded-xl px-4 py-3 text-left disabled:opacity-60 {selectedId ===
							snap.id
								? 'bg-background shadow-sm'
								: 'hover:bg-accent/60'}"
							disabled={pendingId !== null}
							onclick={() => pick(snap)}
						>
							<span class="flex items-center justify-between gap-2">
								<!-- The remark is the name. Without one, the date is. -->
								<span class="min-w-0 truncate text-sm font-semibold">
									{remark || formatDateTime(snap.createdAt)}
								</span>
								{#if pendingId === snap.id}
									<LoaderCircle class="h-3.5 w-3.5 shrink-0 animate-spin" />
								{/if}
							</span>
							{#if remark}
								<span class="text-xs text-muted-foreground">{formatDateTime(snap.createdAt)}</span>
							{/if}
							{#if author}
								<span class="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
									<span class="h-2 w-2 shrink-0 rounded-full bg-teal-500"></span>
									<span class="truncate">{author}</span>
								</span>
							{/if}
						</button>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
{/if}
