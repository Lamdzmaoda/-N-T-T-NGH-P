import { create } from "zustand";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "@/lib/toast";
import { recurringService } from "@/services/recurringService";
import type { RecurringInput, RecurringTransaction } from "@/types/recurring";

interface RecurringState {
  items: RecurringTransaction[];
  loading: boolean;
  submitting: boolean;
  fetchRecurring: () => Promise<void>;
  saveRecurring: (input: RecurringInput, id?: string) => Promise<boolean>;
  toggleRecurring: (id: string) => Promise<void>;
  skipNextRecurring: (id: string) => Promise<void>;
  removeRecurring: (id: string) => Promise<void>;
}

export const useRecurringStore = create<RecurringState>((set, get) => ({
  items: [],
  loading: false,
  submitting: false,

  fetchRecurring: async () => {
    try {
      set({ loading: true });
      const items = await recurringService.list();
      set({ items });
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tải giao dịch định kỳ."));
    } finally {
      set({ loading: false });
    }
  },

  saveRecurring: async (input, id) => {
    try {
      set({ submitting: true });
      if (id) {
        await recurringService.update(id, input);
        toast.success("Đã cập nhật giao dịch định kỳ.");
      } else {
        await recurringService.create(input);
        toast.success("Đã tạo giao dịch định kỳ.");
      }
      await get().fetchRecurring();
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể lưu giao dịch định kỳ."));
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  toggleRecurring: async (id) => {
    try {
      set({ submitting: true });
      const updated = await recurringService.toggle(id);
      set((s) => ({ items: s.items.map((it) => (it.id === id ? updated : it)) }));
      toast.success(updated.isActive ? "Đã bật lại lịch định kỳ." : "Đã tạm dừng lịch định kỳ.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể cập nhật trạng thái."));
    } finally {
      set({ submitting: false });
    }
  },

  skipNextRecurring: async (id) => {
    try {
      set({ submitting: true });
      const updated = await recurringService.skip(id);
      set((s) => ({ items: s.items.map((it) => (it.id === id ? updated : it)) }));
      toast.success("Đã bỏ qua kỳ chạy tiếp theo.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể bỏ qua kỳ tiếp theo."));
    } finally {
      set({ submitting: false });
    }
  },

  removeRecurring: async (id) => {
    try {
      set({ submitting: true });
      await recurringService.remove(id);
      set((s) => ({ items: s.items.filter((it) => it.id !== id) }));
      toast.success("Đã xóa giao dịch định kỳ.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa giao dịch định kỳ."));
    } finally {
      set({ submitting: false });
    }
  },
}));
