<script lang="ts" module>
	import type { NodeJSON } from 'prosekit/core';

	/** A snapshot the user picked, with its content already loaded and parsed. */
	export type PickedSnap = {
		id: string;
		doc: NodeJSON;
		/** The document's title when the snapshot was taken. */
		title: string;
		/** How to refer to it in the UI, e.g. `snapshot “Fixed typos”`. */
		label: string;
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
		/** Highlights the snapshot currently being compared. */
		selectedId?: string | null;
		onpick: (snap: PickedSnap) => void;
	}

	let { docId, selectedId = null, onpick }: Props = $props();

	type DayGroup = { key: string; label: string; snaps: DocSnapPreview[] };

	type View = { status: 'loading' } | { status: 'error' } | { status: 'ready'; groups: DayGroup[] };

	let view = $state.raw<View>({ status: 'loading' });
	let pendingId = $state<string | null>(null);
	let requestId = 0;

	function formatDateTime(iso: string) {
		return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	}

	function formatTime(iso: string) {
		return new Date(iso).toLocaleTimeString(undefined, { timeStyle: 'short' });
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

	/** Newest first, split into one group per calendar day (in the user's timezone). */
	function groupByDay(list: DocSnapPreview[]): DayGroup[] {
		const sorted = [...list].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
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

		view =
			result instanceof Error
				? { status: 'error' }
				: { status: 'ready', groups: groupByDay(result) };
	}

	// The store sets its own state while loading, so the call must not be tracked
	// (it would re-run this effect) and must not happen inside a $derived.
	$effect(() => {
		const id = docId;
		untrack(() => void load(id));
	});

	async function pick(snap: DocSnapPreview) {
		if (pendingId) return;
		pendingId = snap.id;
		const result = await docsStore.getSnap(docId, snap.id);
		pendingId = null;

		if (result instanceof Error) {
			toast.error(result.message || "Couldn't load this snapshot.");
			return;
		}

		let doc: NodeJSON;
		try {
			doc = JSON.parse(result.content);
		} catch {
			toast.error("This snapshot's content is invalid.");
			return;
		}

		const remark = snap.remark?.trim();
		onpick({
			id: snap.id,
			doc,
			title: result.title,
			label: remark ? `snapshot “${remark}”` : `the snapshot from ${formatDateTime(snap.createdAt)}`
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
{:else if view.groups.length === 0}
	<p class="py-10 text-center text-sm text-muted-foreground">No snapshots yet.</p>
{:else}
	<div class="flex flex-col gap-3">
		{#each view.groups as group (group.key)}
			<section>
				<!-- -mx-4 px-4 cancels the panel padding, so the sticky background spans the full width -->
				<h3
					class="sticky -top-4 z-10 -mx-4 bg-background px-4 py-1.5 text-sm font-medium text-muted-foreground md:top-0"
				>
					{group.label}
				</h3>
				<ul class="-mx-2 flex flex-col">
					{#each group.snaps as snap (snap.id)}
						{@const remark = snap.remark?.trim()}
						<li>
							<button
								type="button"
								class="flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left hover:bg-accent disabled:opacity-60 {selectedId ===
								snap.id
									? 'bg-accent'
									: ''}"
								disabled={pendingId !== null}
								onclick={() => pick(snap)}
							>
								<span class="min-w-0 truncate text-sm {remark ? 'font-medium' : 'text-xs'}">
									{remark || formatDateTime(snap.createdAt)}
								</span>
								{#if pendingId === snap.id}
									<LoaderCircle class="h-3.5 w-3.5 shrink-0 animate-spin" />
								{:else}
									<span class="shrink-0 text-xs text-muted-foreground">
										{formatTime(snap.createdAt)}
									</span>
								{/if}
							</button>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
{/if}