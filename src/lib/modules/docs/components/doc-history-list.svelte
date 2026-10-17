<script lang="ts" module>
	import type { NodeJSON } from 'prosekit/core';

	/** A snapshot the user picked, with its content already loaded and parsed. */
	export type PickedSnap = {
		id: string;
		doc: NodeJSON;
		/** How to refer to it in the UI, e.g. `snapshot “Fixed typos”`. */
		label: string;
	};
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { Button } from '$lib/components/ui/button/index.js';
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

	type View =
		| { status: 'loading' }
		| { status: 'error' }
		| { status: 'ready'; snaps: DocSnapPreview[] };

	let view = $state.raw<View>({ status: 'loading' });
	let pendingId = $state<string | null>(null);
	let requestId = 0;

	function formatDate(iso: string) {
		return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	}

	function newestFirst(list: DocSnapPreview[]) {
		return [...list].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
	}

	async function load(id: string) {
		const current = ++requestId;
		view = { status: 'loading' };

		const result = await docsStore.getDocSnaps(id);
		if (current !== requestId) return; // a newer load started; ignore this one

		view = result instanceof Error ? { status: 'error' } : { status: 'ready', snaps: newestFirst(result) };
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
			label: remark ? `snapshot “${remark}”` : `the snapshot from ${formatDate(snap.createdAt)}`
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
	<p class="py-10 text-center text-sm text-muted-foreground">No snapshots yet.</p>
{:else}
	<ul class="-mx-2 flex flex-col">
		{#each view.snaps as snap (snap.id)}
			<li>
				<button
					type="button"
					class="flex w-full flex-col gap-0.5 rounded-md px-2 py-2 text-left hover:bg-accent disabled:opacity-60 {selectedId ===
					snap.id
						? 'bg-accent'
						: ''}"
					disabled={pendingId !== null}
					onclick={() => pick(snap)}
				>
					<span class="flex items-center justify-between gap-2">
						<span class="truncate text-sm font-medium">{snap.remark?.trim() || 'No remark'}</span>
						{#if pendingId === snap.id}
							<LoaderCircle class="h-3.5 w-3.5 shrink-0 animate-spin" />
						{/if}
					</span>
					<span class="text-xs text-muted-foreground">{formatDate(snap.createdAt)}</span>
					{#if snap.preview}
						<span class="line-clamp-2 text-xs text-muted-foreground">{snap.preview}</span>
					{/if}
				</button>
			</li>
		{/each}
	</ul>
{/if}