<!-- src/routes/sign-in/SignInForm.svelte -->
<script lang="ts">
  import * as Card from '$lib/components/ui/card/index.js';
  import { Button } from '$lib/components/ui/button/index.js';
  import {
    FieldGroup,
    Field,
    FieldLabel,
    FieldDescription,
    FieldSeparator
  } from '$lib/components/ui/field/index.js';
  import { Input } from '$lib/components/ui/input/index.js';
  import { cn } from '$lib/utils.js';
  import type { HTMLAttributes } from 'svelte/elements';
  import { googleSignUp, emailSignIn } from '$lib/modules/auth/auth-client';
  import { Loader, Eye, EyeOff } from 'lucide-svelte';
  import { toast } from 'svelte-sonner';
  import { resolve } from '$app/paths';
  import { useId } from 'bits-ui';

	import Turnstile from './turnstile.svelte';
  let turnstileToken = $state('');
  let turnstileRender = $state(0);

  let { class: className, ...restProps }: HTMLAttributes<HTMLDivElement> = $props();

  let email = $state('');
  let password = $state('');
  let showPassword = $state(false);
  let isSubmitting = $state(false);
  let isGoogleLoading = $state(false);

  function togglePassword() {
    showPassword = !showPassword;
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    try {
      const { error } = await emailSignIn(email, password, turnstileToken);
      if (error) {
        toast.error(error.message ?? 'Failed to sign in');
      }
    } catch (error: any) {
      toast.error(error.message ?? 'An unexpected error occurred');
    } finally {
      isSubmitting = false;
      turnstileToken = ''
      turnstileRender ++
    }
  }

  async function handleGoogleSignIn() {
    isGoogleLoading = true;
    try {
      const { error } = await googleSignUp();
      if (error) {
        toast.error(error.message ?? 'Failed to sign in with Google');
      }
    } catch (error: any) {
      toast.error(error.message ?? 'Failed to sign in with Google');
    } finally {
      isGoogleLoading = false;
    }
  }

  const id = useId();
</script>

<div class={cn('w-full max-w-md mx-auto flex flex-col gap-4 sm:gap-6', className)} {...restProps}>
  <Card.Root class="w-full overflow-hidden border-0 ring-0 p-0 shadow-none">
    <Card.Content class="p-0 border-0 bg-background">
      <form class="p-0 sm:p-4" onsubmit={handleSubmit}>
        <FieldGroup class="gap-4 sm:gap-5">
          <!-- Form Header -->
          <div class="flex flex-col items-center gap-1.5 text-center">
            <h1 class="text-2xl font-bold tracking-tight">Welcome back</h1>
            <p class="text-sm text-balance text-muted-foreground">
              Sign in to access your Docs workspace
            </p>
          </div>

          <!-- Email Field -->
          <Field>
            <FieldLabel for="email-{id}">Email</FieldLabel>
            <Input
              id="email-{id}"
              bind:value={email}
              type="email"
              placeholder="m@example.com"
              required
              class="h-10"
            />
          </Field>

          <!-- Password Field -->
          <Field>
            <FieldLabel for="password-{id}">Password</FieldLabel>
            <div class="relative">
              <Input
                id="password-{id}"
                type={showPassword ? 'text' : 'password'}
                bind:value={password}
                required
                class="h-10 pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                class="absolute top-0 right-0 h-full px-3 text-muted-foreground hover:bg-transparent hover:text-foreground"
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
          </Field>
          {#key turnstileRender}
          <Field class="w-fit mx-auto">
            <Turnstile bind:token={turnstileToken} />
          </Field>
          {/key}
          <!-- Submit Button -->
          <Field>
            <Button disabled={isSubmitting || !turnstileToken} type="submit" class="w-full h-10 font-medium">
              {#if isSubmitting}
                <Loader class="mr-2 h-4 w-4 animate-spin" />
                Signing In...
              {:else}
                Sign In
              {/if}
            </Button>
          </Field>

          <FieldSeparator class="*:data-[slot=field-separator-content]:bg-card my-1 sm:my-2">
            Or continue with
          </FieldSeparator>
          
          <!-- Google Social Auth Button -->
          <Field>
            <Button
              variant="outline"
              type="button"
              class="w-full h-10 gap-2 font-medium"
              disabled={isGoogleLoading}
              onclick={handleGoogleSignIn}
            >
              {#if isGoogleLoading}
                <Loader class="h-4 w-4 animate-spin" />
              {:else}
                <img class="h-4 w-4" src="/assets/images/google.svg" alt="Google Logo" />
              {/if}
              Continue with Google
            </Button>
          </Field>

          <!-- Footer Redirect -->
          <FieldDescription class="text-center text-xs sm:text-sm">
            Don't have an account?
            <a href={resolve('/sign-up')} class="font-medium underline underline-offset-4 hover:text-primary">
              Sign up
            </a>
          </FieldDescription>
        </FieldGroup>
      </form>
    </Card.Content>
  </Card.Root>

  <!-- Legal Notice -->
  <FieldDescription class="px-4 text-center text-xs text-muted-foreground">
    By clicking continue, you agree to our
    <a href="#top" class="underline underline-offset-2 hover:text-foreground">Terms of Service</a>
    and
    <a href="#top" class="underline underline-offset-2 hover:text-foreground">Privacy Policy</a>.
  </FieldDescription>
</div>