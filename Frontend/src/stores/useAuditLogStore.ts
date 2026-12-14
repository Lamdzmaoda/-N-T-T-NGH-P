import { auditService } from "@/services/auditService";
import type { AuditFilterParams } from "@/types/audit";
import type { AuditLogState } from "@/types/store";
import { toast } from "sonner";
import { create } from "zustand";

const defaultFilters: AuditFilterParams = {
  keyword: "",
  action: "",
  targetType: "",
  startDate: "",
  endDate: "",
  page: 0,
  size: 20,
};

export const useAuditLogStore = create<AuditLogState>((set, get) => ({
  logPage: null,
  filterOptions: { actions: [], targetTypes: [] },
  loading: false,
  filters: { ...defaultFilters },

  setFilters: (newFilters) => {
    set((state) => ({ filters: { ...state.filters, ...newFilters } }));
  },

  resetFilters: () => {
    set({ filters: { ...defaultFilters } });
    get().fetchLogs(0);
  },

  fetchLogs: async (pageOverride) => {
    try {
      set({ loading: true });
      const currentFilters = get().filters;
      const targetPage =
        pageOverride !== undefined ? pageOverride : (currentFilters.page ?? 0);

      const data = await auditService.getLogs({
        ...currentFilters,
        page: targetPage,
      });

      set({
        logPage: data,
        filters: { ...currentFilters, page: targetPage },
      });
    } catch (error) {
      console.error("Lỗi tải nhật ký hoạt động:", error);
      toast.error("Không thể tải nhật ký hoạt động");
    } finally {
      set({ loading: false });
    }
  },

  fetchFilterOptions: async () => {
    try {
      const data = await auditService.getFilterOptions();
      set({ filterOptions: data });
    } catch (error) {
      console.error("Không tải được bộ lọc nhật ký:", error);
    }
  },
}));
