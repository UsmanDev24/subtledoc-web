import type { NodeJSON, StepJSON } from '@prosekit/core';
import { Slice, type Schema } from '@prosekit/pm/model';
import { ReplaceStep } from '@prosekit/pm/transform';
import type { Commit } from 'prosekit/extensions/commit';

/**
 * Build a Commit that describes the change from `parentJSON` (older doc) to `docJSON`
 * (newer doc). Works for any two docs: saved vs current, or snapshot vs snapshot.
 *
 * The commit contains a single step that replaces the whole parent content with the
 * new content. The viewer's ChangeSet then diffs the two docs to find the real changes.
 *
 * Returns `null` when the docs are equal, or when a doc doesn't fit the given schema.
 *
 * @example
 * const commit = commitBetween(editor.schema, snapshot.content, currentDocJSON);
 * const diffEditor = createEditor({ extension: defineDiffExtension(commit) });
 */
export function commitBetween(
	schema: Schema,
	parentJSON: NodeJSON,
	docJSON: NodeJSON
): Commit | null {
	try {
		const parent = schema.nodeFromJSON(parentJSON);
		const doc = schema.nodeFromJSON(docJSON);

		if (parent.eq(doc)) return null;

		const step = new ReplaceStep(0, parent.content.size, new Slice(doc.content, 0, 0));

		return {
			doc: docJSON,
			parent: parentJSON,
			steps: [step.toJSON() as StepJSON]
		};
	} catch {
		return null;
	}
}
