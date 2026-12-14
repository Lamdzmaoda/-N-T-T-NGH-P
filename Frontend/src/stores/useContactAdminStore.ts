import { contactService } from "@/services/contactService";
import type { ContactFilterParams } from "@/types/contact";
import type { ContactAdminState } from "@/types/store";
import { toast } from "sonner";
import { create } from "zustand";

const defaultFilters: ContactFilterParams = {
  keyword: "",
  status: "",
  page: 0,
  size: 10,
};

export const useContactAdminStore = create<ContactAdminState>((set, get) => ({
  contactPage: null,
  loading: false,
  submitting: false,
  filters: { ...defaultFilters },

  setFilters: (newFilters) => {
    set((state) => ({ filters: { ...state.filters, ...newFilters } }));
  },

  resetFilters: () => {
    set({ filters: { ...defaultFilters } });
    get().fetchContacts(0);
  },

  fetchContacts: async (pageOverride) => {
    try {
      set({ loading: true });
      const currentFilters = get().filters;
      const targetPage =
        pageOverride !== undefined ? pageOverride : (currentFilters.page ?? 0);
      const data = await contactService.getContacts({
        ...currentFilters,
        page: targetPage,
      });
      set({
        contactPage: data,
        filters: { ...currentFilters, page: targetPage },
      });
    } catch (error) {
      console.error("Lỗi tải liên hệ:", error);
      toast.error("Không thể tải danh sách liên hệ");
    } finally {
      set({ loading: false });
    }
  },

  updateContact: async (id, payload) => {
    set({ submitting: true });
    try {
      const updated = await contactService.updateContact(id, payload);
      await get().fetchContacts();
      return updated;
    } finally {
      set({ submitting: false });
    }
  },

  deleteContact: async (id) => {
    set({ submitting: true });
    try {
      await contactService.deleteContact(id);
      await get().fetchContacts();
    } finally {
      set({ submitting: false });
    }
  },
}));
