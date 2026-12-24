import { toast } from "sonner";
import { create } from "zustand";
import { recurringService } from "@/services/recurringService";
import { getErrorMessage } from "@/lib/errorHandler";
import { useAuthStore } from "@/stores/useAuthStore";
import type { RecurringInput, RecurringTransaction } from "@/types/recurring";

interface Filters {
  typeFilter: "ALL" | RecurringTransaction["type"];
  statusFilter: string;
  search: string;
}

const initialFilters: Filters = { typeFilter: "ALL", statusFilter: "all", search: "" };

interface State {
  ownerId?: string;
  items?: RecurringTransaction[];
  error?: string;
  pendingId?: string;
  filters: Filters;
  setFilters: (patch: Partial<Filters>) => void;
  resetFilters: () => void;
  load: (owner: string) => Promise<void>;
  save: (owner: string, input: RecurringInput, id?: string) => Promise<void>;
  change: (owner: string, id: string, action: "toggle" | "skip" | "remove") => Promise<void>;
}

export const useRecurringStore = create<State>((set, get) => {
  let latest = 0;
  const current = (owner: string) => useAuthStore.getState().user?.id === owner;
  return {
    filters: initialFilters,
    setFilters: patch => set(state => ({ filters: { ...state.filters, ...patch } })),
    resetFilters: () => set({ filters: initialFilters }),
    async load(owner) {
      if (!current(owner)) return;
      const request = ++latest;
      const cached = get().ownerId === owner ? get().items : undefined;
      set({ ownerId: owner, items: cached, error: undefined });
      try { const items = await recurringService.list(); if (request === latest && current(owner)) set({ items }); }
      catch (error) {
        if (request !== latest || !current(owner)) return;
        const message = getErrorMessage(error, "Không thể tải giao dịch định kỳ.");
        if (cached) toast.error(message);
        else set({ error: message });
      }
    },
    async save(owner, input, id) {
      if (!current(owner)) throw new Error("Phiên đăng nhập đã thay đổi.");
      if (id) await recurringService.update(id, input); else await recurringService.create(input);
      if (current(owner) && get().ownerId === owner) await get().load(owner);
    },
    async change(owner, id, action) {
      if (!current(owner)) throw new Error("Phiên đăng nhập đã thay đổi.");
      if (get().pendingId) throw new Error("Đang cập nhật lịch định kỳ.");
      set({ pendingId: id });
      try {
        if (action === "remove") {
          await recurringService.remove(id);
          if (current(owner) && get().ownerId === owner) {
            latest++;
            set(state => ({ items: state.items?.filter(item => item.id !== id) }));
          }
        } else {
          const updated = action === "toggle" ? await recurringService.toggle(id) : await recurringService.skip(id);
          if (current(owner) && get().ownerId === owner) {
            latest++;
            set(state => ({ items: state.items?.map(item => item.id === id ? updated : item) }));
          }
        }
      } finally {
        if (current(owner)) set({ pendingId: undefined });
      }
    },
  };
});
