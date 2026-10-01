<script lang="ts">
  import * as Field from "$lib/components/ui/field/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { cn } from "$lib/utils.js";
  import type { HTMLAttributes } from "svelte/elements";
  import { googleSignUp, emailSignUp } from "$lib/auth-client";
  import { Eye, EyeOff, Loader } from "lucide-svelte";
  import { toast } from "svelte-sonner";
	import { resolve } from "$app/paths";
	import { goto } from "$app/navigation";
  

  let { class: className, ...restProps }: HTMLAttributes<HTMLFormElement> = $props();
  let name = $state("");
  let email = $state("");
  let initPassword = $state("");
  let password = $state("");
  let isSubmitting = $state(false);
  let isGoogleLoading = $state(false);

  // States to toggle password visibility
  let showPassword = $state(false);
  let showConfirmPassword = $state(false);

  function togglePassword() {
    showPassword = !showPassword
  }

  function toggleConfirmPassword() {
    showConfirmPassword = !showConfirmPassword
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    if (initPassword !== password) {
			toast.error("Confirm password does not match");
			isSubmitting = false
      return;
    }
    try {
      const { error } = await emailSignUp({
        name,
        email,
        password,
      });
      isSubmitting = false;
      if (error) {
        toast.error(error.message ?? "Couldn't create your account. Try again.");
        return;
      }
      goto(resolve("/"))
    } catch (error: any) {
        isSubmitting = false
       toast.error(error.message ?? "Couldn't create your account. Try again.")
    }
  }
</script>

<form class={cn("flex flex-col gap-6", className)} {...restProps} onsubmit={handleSubmit}>
  <Field.Group>
    <div class="flex flex-col items-center gap-1 text-center">
      <h1 class="text-2xl font-bold">Create your account</h1>
      <p class="text-sm text-balance text-muted-foreground">
        Fill in the form below to create your account
      </p>
    </div>

    <Field.Field>
      <Field.Label for="name">Full Name</Field.Label>
      <Input id="name" type="text" placeholder="John Doe" bind:value={name} required />
    </Field.Field>

    <Field.Field>
      <Field.Label for="email">Email</Field.Label>
      <Input id="email" type="email" placeholder="m@example.com" bind:value={email} required />
      
    </Field.Field>

    <!-- Password Field with Visibility Toggle -->
    <Field.Field>
      <Field.Label for="password">Password</Field.Label>
      <div class="relative">
        <Input
          id="password"
          type={showPassword ? "text" : "password"}
          bind:value={initPassword}
          required
          class="pr-10"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          class="absolute right-0 top-0 h-full px-3 text-muted-foreground hover:bg-transparent hover:text-foreground"
          onclick={togglePassword}
        >
          {#if showPassword}
            <EyeOff class="h-4 w-4" />
          {:else}
            <Eye class="h-4 w-4" />
          {/if}
          <span class="sr-only">Toggle password visibility</span>
        </Button>
      </div>
      <Field.Description>Must be at least 8 characters long.</Field.Description>
    </Field.Field>

    <!-- Confirm Password Field with Visibility Toggle -->
    <Field.Field>
      <Field.Label for="confirm-password">Confirm Password</Field.Label>
      <div class="relative">
        <Input
          id="confirm-password"
          type={showConfirmPassword ? "text" : "password"}
          bind:value={password}
          required
          class="pr-10"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          class="absolute right-0 top-0 h-full px-3 text-muted-foreground hover:bg-transparent hover:text-foreground"
          onclick={toggleConfirmPassword}
        >
          {#if showConfirmPassword}
            <EyeOff class="h-4 w-4" />
          {:else}
            <Eye class="h-4 w-4" />
          {/if}
          <span class="sr-only">Toggle confirm password visibility</span>
        </Button>
      </div>
      <Field.Description>Please confirm your password.</Field.Description>
    </Field.Field>

    <Field.Field>
      <Button type="submit" disabled={isSubmitting}>
        {#if isSubmitting}
                <Loader class="mr-2 h-4 w-4 animate-spin" />
                Creating Account...
              {:else}
                Create Accout
              {/if}
      </Button>
    </Field.Field>

    <Field.Separator>Or continue with</Field.Separator>

    <Field.Field>
      <Button variant="outline"  type="button" onclick={ async () => {
        isGoogleLoading = true;
        try {
          const {error} = await googleSignUp()
          if (error)
          toast(error.message?? " Error")
        } catch (error: any) {
          isGoogleLoading = false
          toast.error(error.message?? "Faild To Sign Up using Google")
        }
        
        
      }}>
        {#if isGoogleLoading}
          <Loader></Loader>
        {:else}
        <img class="h-5" src="/google.svg" alt="Google Logo" />
        {/if}
        Sign up with Google
      </Button>
      <Field.Description class="px-6 text-center">
        Already have an account? <a href={resolve("/sign-in")}>Sign in</a>
      </Field.Description>
    </Field.Field>
  </Field.Group>
</form>