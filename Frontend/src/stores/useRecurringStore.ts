import { create } from "zustand";
import { recurringService } from "@/services/recurringService";
import { getErrorMessage } from "@/lib/errorHandler";
import { useAuthStore } from "@/stores/useAuthStore";
import type { RecurringInput, RecurringTransaction } from "@/types/recurring";

interface State { ownerId?: string; items?: RecurringTransaction[]; error?: string; load: (owner: string) => Promise<void>; save: (owner: string, input: RecurringInput, id?: string) => Promise<void>; change: (owner: string, id: string, action: "toggle" | "skip" | "remove") => Promise<void>; }
export const useRecurringStore = create<State>((set, get) => {
  let latest = 0;
  const current = (owner: string) => useAuthStore.getState().user?.id === owner;
  return {
    async load(owner) {
      if (!current(owner)) return;
      const request = ++latest;
      set({ ownerId: owner, items: undefined, error: undefined });
      try { const items = await recurringService.list(); if (request === latest && current(owner)) set({ items }); }
      catch (error) { if (request === latest && current(owner)) set({ error: getErrorMessage(error, "Không thể tải giao dịch định kỳ.") }); }
    },
    async save(owner, input, id) {
      if (!current(owner)) throw new Error("Phiên đăng nhập đã thay đổi.");
      if (id) await recurringService.update(id, input); else await recurringService.create(input);
      if (current(owner) && get().ownerId === owner) await get().load(owner);
    },
    async change(owner, id, action) {
      if (!current(owner)) throw new Error("Phiên đăng nhập đã thay đổi.");
      if (action === "remove") { await recurringService.remove(id); if (current(owner) && get().ownerId === owner) set((s) => ({ items: s.items?.filter((item) => item.id !== id) })); }
      else { const updated = action === "toggle" ? await recurringService.toggle(id) : await recurringService.skip(id); if (current(owner) && get().ownerId === owner) set((s) => ({ items: s.items?.map((item) => item.id === id ? updated : item) })); }
    },
  };
});
