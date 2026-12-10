<script lang="ts">
	import { MessageSquare, X } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { sessionState } from '#lib/modules/auth/auth-state.svelte.js';

	interface Props {
		open: boolean;
		/**
		 * 'sidebar' (desktop): an aside on the right with its own header.
		 * 'inline' (mobile): fills the editor's place; the header's view menu closes it.
		 */
		variant?: 'sidebar' | 'inline';
		/** The text typed in the input. Bound, so the page clears it after a comment is saved. */
		draft: string;
		onclose: () => void;
		/** Called with the typed text. Saving it (and clearing `draft`) is up to the page. */
		onsubmit: (text: string) => void;
	}

	let { open, variant = 'sidebar', draft = $bindable(), onclose, onsubmit }: Props = $props();

	// The avatar next to the input: the first letter of the signed-in user's name.
	const initial = $derived(
		(sessionState.authStore?.data?.user?.name ?? '').trim().charAt(0).toUpperCase() || '?'
	);

	const canSubmit = $derived(draft.trim().length > 0);

	function submit() {
		if (canSubmit) onsubmit(draft.trim());
	}

	// Ctrl/Cmd+Enter sends, like most comment boxes.
	function handleKeydown(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
			e.preventDefault();
			submit();
		}
	}
</script>

{#if open}
	<aside
		class="flex min-h-0 flex-col bg-background {variant === 'sidebar'
			? 'w-80 shrink-0 border-l'
			: 'flex-1'}"
	>
		{#if variant === 'sidebar'}
			<div class="flex h-14 shrink-0 items-center justify-between border-b px-4">
				<h2 class="text-base font-medium">Comments</h2>
				<Button variant="ghost" size="icon" class="h-8 w-8 shrink-0" onclick={onclose}>
					<X class="h-4 w-4" />
					<span class="sr-only">Close comments</span>
				</Button>
			</div>
		{/if}

		<!-- The list of comments goes here once they can be loaded. -->
		<div class="flex min-h-0 flex-1 flex-col overflow-y-auto px-4">
			<div class="m-auto flex max-w-56 flex-col items-center gap-3 py-10 text-center">
				<span
					class="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground"
				>
					<MessageSquare class="h-5 w-5" />
				</span>
				<div class="space-y-1">
					<p class="text-sm font-medium">No comments yet</p>
					<p class="text-xs text-muted-foreground">Start a conversation about this document.</p>
				</div>
			</div>
		</div>

		<div class="shrink-0 border-t px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
			<div class="flex gap-2">
				<span
					class="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-500 text-sm font-medium text-white"
					aria-hidden="true"
				>
					{initial}
				</span>
				<div
					class="min-w-0 flex-1 rounded-2xl border bg-background transition-shadow focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20"
				>
					<textarea
						bind:value={draft}
						onkeydown={handleKeydown}
						placeholder="Add a comment…"
						aria-label="Add a comment"
						rows="1"
						class="field-sizing-content block max-h-40 min-h-10 w-full resize-none bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground"
					></textarea>
					<!-- The buttons appear once something is typed -->
					{#if draft}
						<div class="flex items-center justify-end gap-1 px-2 pb-2">
							<Button
								variant="ghost"
								size="sm"
								class="h-8 rounded-full"
								onclick={() => (draft = '')}
							>
								Cancel
							</Button>
							<Button size="sm" class="h-8 rounded-full" disabled={!canSubmit} onclick={submit}>
								Comment
							</Button>
						</div>
					{/if}
				</div>
			</div>
		</div>
	</aside>
{/if}