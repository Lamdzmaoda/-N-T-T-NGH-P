import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  ContactFilterParams,
  ContactMessage,
  ContactSubmitRequest,
  ContactUpdateRequest,
} from "@/types/contact";
import type { PageResponse } from "@/types/User";

const buildQuery = (params: ContactFilterParams) => {
  const query = new URLSearchParams();
  if (params.keyword) query.append("keyword", params.keyword);
  if (params.status) query.append("status", params.status);
  if (params.page !== undefined) query.append("page", String(params.page));
  if (params.size !== undefined) query.append("size", String(params.size));
  const qs = query.toString();
  return qs ? `?${qs}` : "";
};

export const contactService = {
  submit: async (data: ContactSubmitRequest): Promise<void> => {
    await api.post<ApiResponse<void>>("/contact", data);
  },

  getContacts: async (params: ContactFilterParams): Promise<PageResponse<ContactMessage>> => {
    const res = await api.get<ApiResponse<PageResponse<ContactMessage>>>(
      `/admin/contacts${buildQuery(params)}`,
    );
    return res.data.result!;
  },

  getContact: async (id: string): Promise<ContactMessage> => {
    const res = await api.get<ApiResponse<ContactMessage>>(`/admin/contacts/${id}`);
    return res.data.result!;
  },

  updateContact: async (id: string, data: ContactUpdateRequest): Promise<ContactMessage> => {
    const res = await api.patch<ApiResponse<ContactMessage>>(`/admin/contacts/${id}`, data);
    return res.data.result!;
  },

  deleteContact: async (id: string): Promise<void> => {
    await api.delete(`/admin/contacts/${id}`);
  },
};
