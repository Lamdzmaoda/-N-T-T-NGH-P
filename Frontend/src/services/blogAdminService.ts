import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type { BlogPost, BlogPostFilterParams, BlogPostRequest } from "@/types/blog";
import type { PageResponse } from "@/types/User";

const buildQuery = (params: BlogPostFilterParams) => {
  const query = new URLSearchParams();
  if (params.keyword) query.append("keyword", params.keyword);
  if (params.status) query.append("status", params.status);
  if (params.page !== undefined) query.append("page", String(params.page));
  if (params.size !== undefined) query.append("size", String(params.size));
  const qs = query.toString();
  return qs ? `?${qs}` : "";
};

export const blogAdminService = {
  getPosts: async (params: BlogPostFilterParams): Promise<PageResponse<BlogPost>> => {
    const res = await api.get<ApiResponse<PageResponse<BlogPost>>>(
      `/admin/blog-posts${buildQuery(params)}`,
    );
    return res.data.result!;
  },

  getPost: async (id: string): Promise<BlogPost> => {
    const res = await api.get<ApiResponse<BlogPost>>(`/admin/blog-posts/${id}`);
    return res.data.result!;
  },

  createPost: async (data: BlogPostRequest): Promise<BlogPost> => {
    const res = await api.post<ApiResponse<BlogPost>>("/admin/blog-posts", data);
    return res.data.result!;
  },

  updatePost: async (id: string, data: BlogPostRequest): Promise<BlogPost> => {
    const res = await api.put<ApiResponse<BlogPost>>(`/admin/blog-posts/${id}`, data);
    return res.data.result!;
  },

  updateStatus: async (id: string, status: "DRAFT" | "PUBLISHED"): Promise<BlogPost> => {
    const res = await api.patch<ApiResponse<BlogPost>>(`/admin/blog-posts/${id}/status`, {
      status,
    });
    return res.data.result!;
  },

  deletePost: async (id: string): Promise<void> => {
    await api.delete(`/admin/blog-posts/${id}`);
  },
};
