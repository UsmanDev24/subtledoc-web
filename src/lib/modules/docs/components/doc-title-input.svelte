<script lang="ts">
	interface Props {
		value: string;
		/** Size and layout classes (the header and the mobile editor title differ). */
		class?: string;
	}

	let { value = $bindable(), class: className = '' }: Props = $props();
</script>

<input
	type="text"
	bind:value
	placeholder="Untitled document"
	aria-label="Title"
	class="bare-input bg-transparent p-0 placeholder:text-muted-foreground/40 {className}"
/>

<style>
	/* Borderless input with no focus ring (beats global base styles). */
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
