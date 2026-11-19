<script lang="ts">
	import ShieldCheck from 'lucide-svelte/icons/shield-check';
	import { resolve } from '$app/paths';
	
	let currentYear = 2026;
	let { children } = $props();
</script>

<div class="flex min-h-dvh flex-col bg-background text-foreground">
	<!-- Page Content Container -->
	<main class="flex-1">
		{@render children?.()}
	</main>

	<!-- Global Footer -->
	<footer class="border-t border-border bg-background/95">
		<div class="mx-auto max-w-7xl px-6 py-12 lg:px-8 lg:py-20">
			<div class="xl:grid xl:grid-cols-3 xl:gap-8">
				<!-- Brand & Mission Column -->
				<div class="space-y-4">
					<a href={resolve('/(public)')} class="flex shrink-0 items-center gap-2.5 text-foreground">
						<img
							class="h-6 w-auto sm:h-8"
							src="/images/subtle-logo.png"
							alt=""
							width="22"
							height="28"
						/>
						<span class="text-md font-brand font-bold tracking-normal sm:text-xl">
							Subtle<span class="text-primary">Doc</span>
						</span>
					</a>

					<p class="max-w-sm text-sm leading-relaxed text-muted-foreground">
						Zero-Knowledge End-to-End Encrypted document editor with automatic visual snapshots and
						side-by-side diffing.
					</p>

					<div
						class="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground shadow-2xs"
					>
						<ShieldCheck class="size-3.5 text-primary" />
						<span>Zero-Knowledge Architecture</span>
					</div>
				</div>

				<!-- Links Columns Grid -->
				<div class="mt-10 grid grid-cols-2 gap-8 sm:grid-cols-3 xl:col-span-2 xl:mt-0">
					<!-- Column 1: Product -->
					<div>
						<h3 class="text-sm font-semibold text-foreground">Product</h3>
						<ul class="mt-4 space-y-2.5 text-sm">
							<li>
								<a
									href="#top"
									class="text-muted-foreground transition-colors hover:text-foreground"
								>
									Features
								</a>
							</li>
							<li>
								<a
									href="#top"
									class="text-muted-foreground transition-colors hover:text-foreground"
								>
									Security & E2EE
								</a>
							</li>
							<li>
								<a
									href="#top"
									class="text-muted-foreground transition-colors hover:text-foreground"
								>
									Visual Snapshots
								</a>
							</li>
							<li>
								<a
									href="#top"
									class="text-muted-foreground transition-colors hover:text-foreground"
								>
									Pricing
								</a>
							</li>
						</ul>
					</div>

					<!-- Column 2: Resources -->
					<div>
						<h3 class="text-sm font-semibold text-foreground">Resources</h3>
						<ul class="mt-4 space-y-2.5 text-sm">
							<li>
								<a
									href="#top"
									class="text-muted-foreground transition-colors hover:text-foreground"
								>
									Documentation
								</a>
							</li>
							<li>
								<a
									href="#top"
									class="text-muted-foreground transition-colors hover:text-foreground"
								>
									API Reference
								</a>
							</li>
							<li>
								<a
									href="#top"
									class="text-muted-foreground transition-colors hover:text-foreground"
								>
									Security Whitepaper
								</a>
							</li>
							<li>
								<a
									href="#top"
									class="text-muted-foreground transition-colors hover:text-foreground"
								>
									System Status
								</a>
							</li>
						</ul>
					</div>

					<!-- Column 3: Legal -->
					<div class="col-span-2 sm:col-span-1">
						<h3 class="text-sm font-semibold text-foreground">Legal & Privacy</h3>
						<ul class="mt-4 space-y-2.5 text-sm">
							<li>
								<a
									href="#top"
									class="text-muted-foreground transition-colors hover:text-foreground"
								>
									Privacy Policy
								</a>
							</li>
							<li>
								<a
									href="#top"
									class="text-muted-foreground transition-colors hover:text-foreground"
								>
									Terms of Service
								</a>
							</li>
							<li>
								<a
									href="#top"
									class="text-muted-foreground transition-colors hover:text-foreground"
								>
									Encryption Spec
								</a>
							</li>
						</ul>
					</div>
				</div>
			</div>

			<!-- Bottom Bar -->
			<p class="mt-6 text-xs text-muted-foreground">
				&copy; {currentYear} SubtleDoc. Built by
				<a
					href="https://github.com/UsmanDev24"
					target="_blank"
					rel="noreferrer"
					class="font-medium underline underline-offset-4 transition-colors hover:text-foreground"
				>
					Usman Ghani
				</a>
			</p>
		</div>
	</footer>
</div>
