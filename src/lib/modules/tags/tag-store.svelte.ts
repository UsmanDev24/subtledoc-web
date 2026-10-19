import { type Tag } from '$lib/modules/tags/tag-types';
import { getTags, createTag, renameTag, deleteTag } from './tag-api';

class TagsStore {
  // Pure array state — never mix Error objects into this array
  tags = $state<Tag[]>([]);
  isLoaded = $state(false);
  isLoading = $state(false);
  error = $state<string | null>(null);
  
  async reload() {
	  this.isLoaded = false;
	  await this.load();
  }
  async load() {
    // Guard against redundant network calls if already loaded or loading
    if (this.isLoaded || this.isLoading) return;

    this.isLoading = true;
    this.error = null;

    const data = await getTags();

    if (data instanceof Error) {
      this.error = data.message;
    } else {
      this.tags = data;
      this.isLoaded = true;
    }

    this.isLoading = false;
  }

  async create(name: string) {
    const result = await createTag(name);

    if (result instanceof Error) {
      return result;
    }

    // Append directly to local state (no server refetch required)
    this.tags = [...this.tags, result];
    return result;
  }

  async rename(tagId: string, updatedName: string) {
    const result = await renameTag(tagId, updatedName);

    if (result instanceof Error) {
      return result;
    }

    // Update the tag in memory
    this.tags = this.tags.map((t) =>
      t.id === tagId ? { ...result } : t
    );
    return result;
  }

  async delete(tagId: string) {
    const result = await deleteTag(tagId);

    if (result instanceof Error) {
      return result;
    }

    // Filter out the tag from memory
    this.tags = this.tags.filter((t) => t.id !== tagId);
    return result;
  }
}

export const tagsStore = new TagsStore();