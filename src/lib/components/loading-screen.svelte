<script lang="ts">
	import { GalleryVerticalEnd, Lock } from 'lucide-svelte';

	let { label = 'Preparing your workspace…' }: { label?: string } = $props();
</script>

<div
	class="relative flex h-dvh w-full flex-col items-center justify-center overflow-hidden bg-background p-4 text-center"
	role="status"
	aria-live="polite"
>
	<!-- Slow breathing glow -->
	<div class="breathe pointer-events-none absolute size-80 rounded-full bg-primary/10 blur-3xl"></div>

	<div class="relative z-10 flex max-w-sm flex-col items-center gap-6">
		<div class="flex items-center gap-2.5">
			<div
				class="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm"
			>
				<GalleryVerticalEnd class="size-6" />
			</div>
			<span class="text-xl font-bold tracking-tight text-foreground">SubtleDoc</span>
		</div>

		<div
			class="flex items-center gap-2 rounded-full border border-border/80 bg-muted/40 px-3.5 py-1.5 text-sm font-medium text-muted-foreground shadow-xs backdrop-blur-xs"
		>
			<Lock class="size-4 shrink-0 text-primary" />
			<span>Zero-Knowledge End-to-End Encrypted</span>
		</div>

		<div class="flex flex-col items-center gap-4 pt-2">
			<!-- Three soft dots instead of a spinning loader -->
			<div class="flex gap-1.5" aria-hidden="true">
				<span class="dot size-2 rounded-full bg-primary/60" style="animation-delay: 0s"></span>
				<span class="dot size-2 rounded-full bg-primary/60" style="animation-delay: 0.25s"></span>
				<span class="dot size-2 rounded-full bg-primary/60" style="animation-delay: 0.5s"></span>
			</div>

			<!-- {#key} makes the text fade in softly when the label changes -->
			{#key label}
				<p class="label text-md font-medium text-foreground">{label}</p>
			{/key}
		</div>
	</div>
</div>

<style>
	@keyframes breathe {
		0%, 100% { transform: scale(0.9); opacity: 0.5; }
		50% { transform: scale(1.1); opacity: 1; }
	}
	@keyframes dot {
		0%, 100% { opacity: 0.25; transform: translateY(0); }
		50% { opacity: 1; transform: translateY(-3px); }
	}
	@keyframes fade-in {
		from { opacity: 0; transform: translateY(2px); }
		to { opacity: 1; transform: none; }
	}
	.breathe { animation: breathe 5s ease-in-out infinite; }
	.dot { animation: dot 1.5s ease-in-out infinite; }
	.label { animation: fade-in 0.4s ease-out; }

	@media (prefers-reduced-motion: reduce) {
		.breathe, .dot, .label { animation: none; }
	}
</style>