<script lang="ts">
  let { token = $bindable('') } = $props();

  let container: HTMLDivElement;

  $effect(() => {
    let widgetId: string | undefined;

    function renderWidget() {
      // @ts-expect-error turnstile is added by Cloudflare's script
      widgetId = window.turnstile.render(container, {
        sitekey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
        callback: (t: string) => (token = t),
        'expired-callback': () => (token = ''),
        'error-callback': () => (token = '')
      });
    }
    // @ts-expect-error turnstile is added by Cloudflare's script
    if (window.turnstile) {
      renderWidget();
    } else {
      // Script is still loading: check every 50ms until it's ready
      const timer = setInterval(() => {
        // @ts-expect-error turnstile is added by Cloudflare's script
        if (window.turnstile) {
          clearInterval(timer);
          renderWidget();
        }
      }, 50);

      return () => {
        clearInterval(timer);
        // @ts-expect-error turnstile is added by Cloudflare's script
        if (widgetId) window.turnstile?.remove(widgetId);
      };
    }

    return () => {
      // @ts-expect-error turnstile is added by Cloudflare's script
      if (widgetId) window.turnstile?.remove(widgetId);
    };
  });
</script>

<div bind:this={container}></div>
<input type="hidden" name="cf-turnstile-response" value={token} />