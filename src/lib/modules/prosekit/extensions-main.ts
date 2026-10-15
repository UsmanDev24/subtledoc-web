import { defineBasicExtension } from 'prosekit/basic'
import { union } from 'prosekit/core'
import { defineDropCursor } from 'prosekit/extensions/drop-cursor'
import { defineBackgroundColor } from 'prosekit/extensions/background-color'
import { defineTextColor } from 'prosekit/extensions/text-color'
import { defineTextAlign } from 'prosekit/extensions/text-align'
import { defineCommitRecorder, type CommitRecorder } from 'prosekit/extensions/commit'

export function defineExtension(commitRecorder: CommitRecorder) {
  return union(
    defineBasicExtension(),
    defineDropCursor({
      color: false,
      width: 4,
      class: 'transition-all bg-blue-500',
    }),
    defineTextColor(),
    defineBackgroundColor(),
    defineTextAlign({ types: ['paragraph', 'heading'] }),
    defineCommitRecorder(commitRecorder),
  )
}

export type EditorExtension = ReturnType<typeof defineExtension>