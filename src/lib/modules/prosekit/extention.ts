import { defineBasicExtension } from 'prosekit/basic'
import { union } from 'prosekit/core'
import { defineDropCursor } from 'prosekit/extensions/drop-cursor'
import { defineBackgroundColor } from 'prosekit/extensions/background-color'
import { defineTextColor } from 'prosekit/extensions/text-color'

export function defineExtension() {
  return union(
    defineBasicExtension(),
    defineDropCursor({
      color: false,
      width: 4,
      class: 'transition-all bg-blue-500',
    }),
    defineTextColor(),
    defineBackgroundColor()
  )
}

export type EditorExtension = ReturnType<typeof defineExtension>