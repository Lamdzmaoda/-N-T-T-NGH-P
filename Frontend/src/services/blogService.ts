import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type { PublishedBlogPost } from "@/types/blog";

export const blogService = {
  getPublishedPost: async (id: string, signal: AbortSignal): Promise<PublishedBlogPost> => {
    const response = await api.get<ApiResponse<PublishedBlogPost>>(
      `/blog/posts/id/${encodeURIComponent(id)}`,
      { signal },
    );
    return response.data.result!;
  },
};
