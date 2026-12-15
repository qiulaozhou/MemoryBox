import { create } from 'zustand';
import { TagResponse } from '../types/diary.types';

interface TagState {
  tags: TagResponse[];
  selectedTags: number[];
  loading: boolean;
  error: string | null;

  // Actions
  setTags: (tags: TagResponse[]) => void;
  addTag: (tag: TagResponse) => void;
  updateTag: (tag: TagResponse) => void;
  removeTag: (tagId: number) => void;
  setSelectedTags: (tagIds: number[]) => void;
  toggleTag: (tagId: number) => void;
  clearSelectedTags: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useTagStore = create<TagState>((set) => ({
  tags: [],
  selectedTags: [],
  loading: false,
  error: null,

  setTags: (tags) => set({ tags }),

  addTag: (tag) =>
    set((state) => ({
      tags: [...state.tags, tag],
    })),

  updateTag: (tag) =>
    set((state) => ({
      tags: state.tags.map((t) => (t.id === tag.id ? tag : t)),
    })),

  removeTag: (tagId) =>
    set((state) => ({
      tags: state.tags.filter((t) => t.id !== tagId),
      selectedTags: state.selectedTags.filter((id) => id !== tagId),
    })),

  setSelectedTags: (tagIds) => set({ selectedTags: tagIds }),

  toggleTag: (tagId) =>
    set((state) => ({
      selectedTags: state.selectedTags.includes(tagId)
        ? state.selectedTags.filter((id) => id !== tagId)
        : [...state.selectedTags, tagId],
    })),

  clearSelectedTags: () => set({ selectedTags: [] }),

  setLoading: (loading) => set({ loading }),

  setError: (error) => set({ error }),
}));
