import type { Extension } from 'prosekit/core'
import { defineSvelteNodeView, type SvelteNodeViewComponent } from 'prosekit/svelte'

import ImageView from './ui/image-view-diff.svelte'

export function defineImageView(): Extension {
  return defineSvelteNodeView({
    name: 'image',
    component: ImageView as SvelteNodeViewComponent,
  })
}