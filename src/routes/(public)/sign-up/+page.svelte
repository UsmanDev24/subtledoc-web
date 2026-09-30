<script lang="ts">
	import GalleryVerticalEndIcon from '@lucide/svelte/icons/gallery-vertical-end';
	import SignupForm from '$lib/components/signup-form.svelte';
	import { resolve } from '$app/paths';
  
</script>

<div class="grid lg:h-dvh overflow-hidden lg:grid-cols-2">
	<div class="relative hidden h-dvh  bg-muted lg:flex lg:flex-col justify-center items-center">
		<a href={resolve("/")} class="flex items-center gap-2 font-medium">
			<div
				class="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground"
			>
				<GalleryVerticalEndIcon class="size-4" />
			</div>
			Docs App
		</a>
	</div>
	<div class="flex flex-col gap-4 p-6 md:p-10 overflow-auto">
    <div class="relative lg:hidden flex justify-center">
		<a href={resolve("/")} class="flex items-center gap-2 font-medium">
			<div
				class="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground"
			>
				<GalleryVerticalEndIcon class="size-4" />
			</div>
			Docs App
		</a>
	</div>
		<div class="flex flex-1 items-center justify-center">
			<div class="w-full max-w-xs">
				<SignupForm />
			</div>
		</div>
	</div>
</div>
