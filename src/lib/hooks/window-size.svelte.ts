// src/lib/hooks/window-size.svelte.ts
// Call inside a component's <script> (it uses $effect, so it needs component context).

interface Options {
  /** Width (px) below which the device is treated as mobile. Default 768 (Tailwind `md`). */
  mobileBreakpoint?: number;
  /** Keyboard height (px) above which we consider the on-screen keyboard open. */
  keyboardThreshold?: number;
}

export function useWindowSize(options: Options = {}) {
  const breakpoint = options.mobileBreakpoint ?? 768;
  const keyboardThreshold = options.keyboardThreshold ?? 80;

  let width = $state(window.innerWidth);
  let height = $state(window.innerHeight);
  let keyboardOffset = $state(0);

  function update() {
    width = window.innerWidth;
    height = window.innerHeight;

    // The visual viewport shrinks when the touch keyboard opens (esp. iOS Safari).
    // The gap between the layout viewport bottom and the visual viewport bottom
    // is the keyboard height -> use it to lift fixed elements above the keyboard.
    const vv = window.visualViewport;
    keyboardOffset = vv
      ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
      : 0;
  }

  $effect(() => {
    update();

    const vv = window.visualViewport;
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      vv?.removeEventListener('resize', update);
      vv?.removeEventListener('scroll', update);
    };
  });

  return {
    get width() {
      return width;
    },
    get height() {
      return height;
    },
    get isMobile() {
      return width > 0 && width < breakpoint;
    },
    /** Pixels between the bottom of the layout viewport and the top of the keyboard. */
    get keyboardOffset() {
      return keyboardOffset;
    },
    get isKeyboardOpen() {
      return keyboardOffset > keyboardThreshold;
    }
  };
}