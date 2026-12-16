import { blogAdminService } from "@/services/blogAdminService";
import type { BlogPostFilterParams } from "@/types/blog";
import type { BlogAdminState } from "@/types/store";
import { toast } from "sonner";
import { create } from "zustand";

const defaultFilters: BlogPostFilterParams = {
  keyword: "",
  status: "",
  page: 0,
  size: 10,
};

export const useBlogAdminStore = create<BlogAdminState>((set, get) => ({
  postPage: null,
  loading: false,
  submitting: false,
  filters: { ...defaultFilters },

  setFilters: (newFilters) => {
    set((state) => ({ filters: { ...state.filters, ...newFilters } }));
  },

  resetFilters: () => {
    set({ filters: { ...defaultFilters } });
    get().fetchPosts(0);
  },

  fetchPosts: async (pageOverride) => {
    try {
      set({ loading: true });
      const currentFilters = get().filters;
      const targetPage =
        pageOverride !== undefined ? pageOverride : (currentFilters.page ?? 0);

      const data = await blogAdminService.getPosts({
        ...currentFilters,
        page: targetPage,
      });

      set({
        postPage: data,
        filters: { ...currentFilters, page: targetPage },
      });
    } catch (error) {
      console.error("Lỗi tải danh sách bài viết:", error);
      toast.error("Không thể tải danh sách bài viết");
    } finally {
      set({ loading: false });
    }
  },

  createPost: async (payload) => {
    set({ submitting: true });
    try {
      await blogAdminService.createPost(payload);
      await get().fetchPosts(0);
    } finally {
      set({ submitting: false });
    }
  },

  updatePost: async (id, payload) => {
    set({ submitting: true });
    try {
      await blogAdminService.updatePost(id, payload);
      await get().fetchPosts();
    } finally {
      set({ submitting: false });
    }
  },

  updateStatus: async (id, status) => {
    set({ submitting: true });
    try {
      await blogAdminService.updateStatus(id, status);
      await get().fetchPosts();
    } finally {
      set({ submitting: false });
    }
  },

  deletePost: async (id) => {
    set({ submitting: true });
    try {
      await blogAdminService.deletePost(id);
      await get().fetchPosts();
    } finally {
      set({ submitting: false });
    }
  },
}));
