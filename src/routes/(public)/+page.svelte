<script lang="ts">
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import Skeleton from '#lib/components/ui/skeleton/skeleton.svelte';
	import {
		Loader,
		LogOut,
		LayoutDashboard,
		GalleryVerticalEnd,
		ShieldCheck,
		History,
		Users,
		FileText,
		Tag,
		Trash2,
		TriangleAlert,
		ArrowRight,
		Lock,
		GitCompare,
		User,
		AlertTriangle
	} from 'lucide-svelte';
	import { handleSignOut, deleteAccount } from '#lib/modules/auth/auth-client.js';
	import {
		sessionState
	} from '#lib/modules/auth/auth-state.svelte.js';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { toast } from 'svelte-sonner';

	// --- Session & State ---
	const sessionData = $derived(sessionState.authStore);
	const isAuthenticated = $derived(sessionState.isAuthenticated);
	const userName = $derived(sessionData?.data?.user?.name ?? 'User');

	// Popup confirmation states
	let showLogoutModal = $state(false);
	let showDeleteModal = $state(false);
	let isActionPending = $state(false);

	$effect(() => {
		if (sessionState.isAuthenticated && !sessionState.initialDashRedirect) {
			goto(resolve('dashboard'));
		}
		return () => {
			if (isAuthenticated && !sessionState.initialDashRedirect) {
				sessionState.initialDashRedirect = true;
			}
		};
	});

	// --- Logic Handlers ---
	async function confirmLogout() {
		isActionPending = true;
		try {
			await handleSignOut();
		} catch (error: any) {
			toast.error(error.message ?? 'Failed To Sign Out');
		} finally {
			isActionPending = false;
			showLogoutModal = false;
		}
	}

	async function confirmDeleteAccount() {
		isActionPending = true;
		try {
			const { data, error } = await deleteAccount();
			if (data?.success) {
				toast.success(data.message);
			}
			if (error) toast.error(error.message ?? 'Failed To Delete Account');
		} catch (error: any) {
			toast.error(error.message ?? 'Failed To Delete Account');
		} finally {
			isActionPending = false;
			showDeleteModal = false;
		}
	}
</script>

<svelte:head>
	<title>SubtleDoc: End-to-End Encrypted Docs</title>
	<meta
		name="description"
		content="Write and store documents with end-to-end encryption. Only you can read them, not even us."
	/>
</svelte:head>

{#if sessionState.exists && !sessionState.initialDashRedirect}
	<!-- Initial Session Loading Screen -->
	<div
		class="relative flex h-dvh w-full flex-col items-center justify-center overflow-hidden bg-background p-4 text-center"
	>
		<!-- Subtle ambient glow matching the main theme -->

		<div class="pointer-events-none absolute size-80 rounded-full bg-primary/5 blur-3xl"></div>

		<div
			class="relative z-10 flex max-w-sm animate-in flex-col items-center gap-6 duration-200 zoom-in-95 fade-in"
		>
			<!-- SubtleDoc Logo Header -->
			<div class="flex items-center gap-2.5">
				<div
					class="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm"
				>
					<GalleryVerticalEnd class="size-6" />
				</div>
				<span class="text-xl font-bold tracking-tight text-foreground">SubtleDoc</span>
			</div>

			<!-- Zero-Knowledge E2EE Reminder Badge -->
			<div
				class="flex items-center gap-2 rounded-full border border-border/80 bg-muted/40 px-3.5 py-1.5 text-sm font-medium text-muted-foreground shadow-xs backdrop-blur-xs"
			>
				<Lock class="size-4 shrink-0 text-primary" />
				<span>Zero-Knowledge End-to-End Encrypted</span>
			</div>

			<!-- Loading Spinner & Workspace Message -->
			<div class="flex flex-col items-center gap-3 pt-2">
				<Loader class="size-6 animate-spin text-primary" />
				<div class="space-y-1">
					<p class="text-md font-medium text-foreground">
						<!-- TODO: Add logic here for dynamic loading steps if desired -->
						Preparing your workspace...
					</p>
				</div>
			</div>
		</div>
	</div>
{:else}
	<!-- Top Navigation Bar -->
	<header
		class="sticky top-0 z-40 w-full border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-8"
	>
		<div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 sm:gap-4">
			<!-- Brand Logo -->
			<a href={resolve('/')} class="flex shrink-0 items-center gap-2 font-semibold text-foreground">
				<div
					class="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs"
				>
					<GalleryVerticalEnd class="size-4" />
				</div>
				<span class="text-base font-bold tracking-tight sm:text-lg">SubtleDoc</span>
			</a>

			<!-- Header Actions -->
			<div class="flex items-center gap-2 sm:gap-3">
				{#if sessionState.loading}
					<Skeleton class="h-9 w-20 rounded-lg sm:w-24" />
					<Skeleton class="h-9 w-9 rounded-full sm:w-24 sm:rounded-lg" />
				{:else if isAuthenticated}
					<!-- Dashboard Button -->
					<a href={resolve('dashboard')} class={buttonVariants({ variant: 'outline', size: 'sm' })}>
						<LayoutDashboard class="size-4 sm:mr-2" />
						<span class="inline">Dashboard</span>
					</a>

					<!-- User Options Dropdown -->
					<DropdownMenu.Root>
						<DropdownMenu.Trigger
							class={buttonVariants({ variant: 'outline', size: 'icon' }) + ' rounded-full'}
						>
							<User class="size-4" />
							<span class="sr-only">Toggle user menu</span>
						</DropdownMenu.Trigger>

						<DropdownMenu.Content align="end" class="w-48">
							<DropdownMenu.Label class="font-normal text-muted-foreground">
								Account
							</DropdownMenu.Label>

							<!-- Sign Out Trigger -->
							<DropdownMenu.Item
								class="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
								onclick={() => {
									// TODO: Add any custom click handler before opening modal if needed
									showLogoutModal = true;
								}}
							>
								<LogOut class="mr-2 size-4" />
								Sign Out
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				{:else}
					<!-- Sign In Link -->

					<a href={resolve('sign-in')} class={buttonVariants({ variant: 'ghost', size: 'sm' })}
						>Sign In</a
					>

					<!-- Get Started CTA (Always visible) -->

					<a href={resolve('sign-up')} class={buttonVariants({ variant: 'default', size: 'sm' })}
						>Get Started</a
					>
				{/if}
			</div>
		</div>
	</header>

	<!-- Page Body -->
	<main class="relative overflow-hidden bg-background">
		<!-- Ambient Background Lighting -->
		<div
			class="pointer-events-none absolute -top-40 -right-40 size-96 rounded-full bg-primary/5 blur-3xl"
		></div>
		<div
			class="pointer-events-none absolute top-1/2 -left-40 size-96 rounded-full bg-primary/5 blur-3xl"
		></div>

		<div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
			<!-- Authenticated User Banner (Shown when logged in) -->
			{#if isAuthenticated}
				<div
					class="mb-12 flex flex-col items-center justify-between gap-4 rounded-2xl border border-border bg-muted/40 p-6 shadow-xs sm:flex-row sm:p-8"
				>
					<div class="space-y-1 text-center sm:text-left">
						<h2 class="text-xl font-bold text-foreground sm:text-2xl">
							Welcome back, {userName}! 👋
						</h2>
						<p class="text-sm text-muted-foreground">
							You are signed in. Your encrypted workspace is ready for you.
						</p>
					</div>

					<div class="flex flex-wrap items-center justify-center gap-3">
						<a href={resolve('dashboard')} class={buttonVariants({ variant: 'default' })}>
							<LayoutDashboard class="mr-2 size-4" />
							Go to Workspace
						</a>

						<Button variant="destructive" size="default" onclick={() => (showDeleteModal = true)}
							><Trash2 class="mr-1.5 size-4" /> Delete Account</Button
						>
					</div>
				</div>
			{/if}

			<!-- Hero Header -->
			<div class="mx-auto max-w-3xl space-y-6 text-center">
				<!-- Development Status Notice -->
				<div class="flex flex-col items-center justify-center gap-3">
					<div
						class="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-600 shadow-xs dark:text-amber-600"
					>
						<AlertTriangle class="size-3.5 shrink-0" />
						<span>Under Development • Not Fully Ready</span>
					</div>

					<div
						class="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3.5 py-1 text-[0.8rem] font-medium text-foreground/90 shadow-xs"
					>
						<Lock class="size-4" />
						<span>Zero-Knowledge End-to-End Encryption</span>
					</div>
				</div>

				<h1
					class="text-4xl leading-[1.15] font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl"
				>
					End-to-End Encrypted Documents.
					<span class="block text-primary">Private by Default.</span>
				</h1>

				<p class="mx-auto max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
					Craft, edit, and collaborate on documents with true client-side privacy. Every update
					automatically captures a visual snapshot so you can review side-by-side changes
					seamlessly.
				</p>

				{#if !isAuthenticated}
					<div class="flex flex-wrap items-center justify-center gap-3 pt-2">
						<a href={resolve('sign-up')} class={buttonVariants({ variant: 'default', size: 'lg' })}>
							Get Started Free
							<ArrowRight class="ml-2 size-4" />
						</a>
						<a href={resolve('sign-in')} class={buttonVariants({ variant: 'outline', size: 'lg' })}>
							Sign In
						</a>
					</div>
				{/if}
			</div>

			<!-- Feature Grid Showcase -->
			<section class="mt-16 lg:mt-24">
				<div class="mb-10 space-y-2 text-center">
					<h2 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
						Built for uncompromising security & precision
					</h2>
					<p class="text-sm text-muted-foreground">
						A modern document editor engineered for privacy, speed, and effortless version tracking.
					</p>
				</div>

				<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					<!-- Feature 1: E2EE -->
					<div
						class="flex flex-col justify-between rounded-2xl border border-primary/20 bg-primary/5 p-6 shadow-xs transition-all hover:border-primary/40 hover:shadow-md"
					>
						<div class="space-y-3">
							<div
								class="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs"
							>
								<ShieldCheck class="size-5" />
							</div>
							<h3 class="text-base font-semibold text-foreground">Zero-Knowledge E2EE</h3>
							<p class="text-sm leading-relaxed text-muted-foreground">
								Your documents are encrypted directly in your browser before saving. No one—not even
								our servers—can read or access your private documents.
							</p>
						</div>
					</div>

					<!-- Feature 2: Visual Snapshots & Diffing -->
					<div
						class="flex flex-col justify-between rounded-2xl border border-border/80 bg-background/80 p-6 shadow-xs backdrop-blur-xs transition-all hover:border-border hover:shadow-md"
					>
						<div class="space-y-3">
							<div
								class="flex size-10 items-center justify-center rounded-xl bg-muted text-primary"
							>
								<GitCompare class="size-5" />
							</div>
							<h3 class="text-base font-semibold text-foreground">Visual Side-by-Side Snapshots</h3>
							<p class="text-sm leading-relaxed text-muted-foreground">
								Every edit automatically creates a snapshot. Easily compare document revisions
								side-by-side with visual HTML diffing—no complex code or line numbers.
							</p>
						</div>
					</div>

					<!-- Feature 3: Real-Time Collaboration -->
					<div
						class="flex flex-col justify-between rounded-2xl border border-border/80 bg-background/80 p-6 shadow-xs backdrop-blur-xs transition-all hover:border-border hover:shadow-md"
					>
						<div class="space-y-3">
							<div
								class="flex size-10 items-center justify-center rounded-xl bg-muted text-primary"
							>
								<Users class="size-5" />
							</div>
							<h3 class="text-base font-semibold text-foreground">Encrypted Collaboration</h3>
							<p class="text-sm leading-relaxed text-muted-foreground">
								Multiplayer document editing with live cursors and inline feedback—completely
								encrypted end-to-end without sacrificing real-time speed.
							</p>
						</div>
					</div>

					<!-- Feature 4: Rich Text Editor -->
					<div
						class="flex flex-col justify-between rounded-2xl border border-border/80 bg-background/80 p-6 shadow-xs backdrop-blur-xs transition-all hover:border-border hover:shadow-md"
					>
						<div class="space-y-3">
							<div
								class="flex size-10 items-center justify-center rounded-xl bg-muted text-primary"
							>
								<FileText class="size-5" />
							</div>
							<h3 class="text-base font-semibold text-foreground">Block-Based Rich Editor</h3>
							<p class="text-sm leading-relaxed text-muted-foreground">
								Intuitive block editing with slash commands, markdown formatting, syntax-highlighted
								code blocks, and media embedding.
							</p>
						</div>
					</div>

					<!-- Feature 5: Version History -->
					<div
						class="flex flex-col justify-between rounded-2xl border border-border/80 bg-background/80 p-6 shadow-xs backdrop-blur-xs transition-all hover:border-border hover:shadow-md"
					>
						<div class="space-y-3">
							<div
								class="flex size-10 items-center justify-center rounded-xl bg-muted text-primary"
							>
								<History class="size-5" />
							</div>
							<h3 class="text-base font-semibold text-foreground">Instant Revision Time Travel</h3>
							<p class="text-sm leading-relaxed text-muted-foreground">
								Restore any historical document state with a single click. Browse past iterations
								visually while maintaining complete encryption integrity.
							</p>
						</div>
					</div>

					<!-- Feature 6: Smart Tagging & Search -->
					<div
						class="flex flex-col justify-between rounded-2xl border border-border/80 bg-background/80 p-6 shadow-xs backdrop-blur-xs transition-all hover:border-border hover:shadow-md"
					>
						<div class="space-y-3">
							<div
								class="flex size-10 items-center justify-center rounded-xl bg-muted text-primary"
							>
								<Tag class="size-5" />
							</div>
							<h3 class="text-base font-semibold text-foreground">Taxonomies & Search</h3>
							<p class="text-sm leading-relaxed text-muted-foreground">
								Keep your workspace organized with custom tags, instant indexed search, and dynamic
								views across all your encrypted documents.
							</p>
						</div>
					</div>
				</div>
			</section>
		</div>
	</main>

	<!-- Footer -->
	<footer
		class="border-t border-border bg-background py-8 text-center text-sm text-muted-foreground"
	>
		<p>Zero-Knowledge E2EE • Built for speed • Visual Snapshots</p>
	</footer>
{/if}

<!-- Confirmation Modal: Sign Out -->
{#if showLogoutModal}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
	>
		<div
			class="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-background p-6 shadow-lg"
		>
			<div class="flex items-center gap-3">
				<div class="flex size-10 items-center justify-center rounded-full bg-muted text-foreground">
					<LogOut class="size-5" />
				</div>
				<div>
					<h3 class="text-base font-semibold text-foreground">Sign Out</h3>
					<p class="text-xs text-muted-foreground">Are you sure you want to log out?</p>
				</div>
			</div>

			<div class="flex justify-end gap-2 pt-2">
				<Button
					variant="outline"
					size="sm"
					disabled={isActionPending}
					onclick={() => (showLogoutModal = false)}>Cancel</Button
				>

				<Button variant="default" size="sm" disabled={isActionPending} onclick={confirmLogout}>
					{#if isActionPending}
						<Loader class="mr-2 size-4 animate-spin" />
						Signing Out…
					{:else}
						Sign Out
					{/if}
				</Button>
			</div>
		</div>
	</div>
{/if}

<!-- Confirmation Modal: Delete Account -->
{#if showDeleteModal}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
	>
		<div
			class="w-full max-w-md space-y-4 rounded-2xl border border-destructive/30 bg-background p-6 shadow-lg"
		>
			<div class="flex items-start gap-3">
				<div
					class="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive"
				>
					<TriangleAlert class="size-5" />
				</div>
				<div class="space-y-1">
					<h3 class="text-base font-semibold text-foreground">Delete Account</h3>
					<p class="text-sm leading-normal text-muted-foreground">
						This action cannot be undone. All your encrypted documents, workspace data, and
						snapshots will be permanently deleted.
					</p>
				</div>
			</div>

			<div class="flex justify-end gap-2 pt-2">
				<Button
					variant="outline"
					size="sm"
					disabled={isActionPending}
					onclick={() => (showDeleteModal = false)}>Cancel</Button
				>

				<Button
					variant="destructive"
					size="sm"
					disabled={isActionPending}
					onclick={confirmDeleteAccount}
				>
					{#if isActionPending}
						<Loader class="mr-2 size-4 animate-spin" />
						Deleting…
					{:else}
						Yes, Delete Account
					{/if}
				</Button>
			</div>
		</div>
	</div>
{/if}
