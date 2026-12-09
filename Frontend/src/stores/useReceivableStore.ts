import { create } from "zustand";
import { getErrorMessage } from "@/lib/errorHandler";
import { receivableService, type Receivable, type ReceivableDetail, type ReceivableInput, type ReceivableUpdate, type ReceivableRepaymentInput } from "@/services/receivableService";
import { useAuthStore } from "@/stores/useAuthStore";

interface State {
  ownerId?: string; items?: Receivable[]; error?: string;
  detail?: { ownerId: string; id: string; data?: ReceivableDetail; error?: string };
  load: (owner: string) => Promise<void>; loadDetail: (owner: string, id: string) => Promise<void>;
  createItem: (owner: string, input: ReceivableInput) => Promise<void>;
  updateItem: (owner: string, id: string, input: ReceivableUpdate) => Promise<void>;
  repay: (owner: string, id: string, input: ReceivableRepaymentInput) => Promise<void>;
  remove: (owner: string, id: string) => Promise<void>;
}
export const useReceivableStore = create<State>((set, get) => {
  let listRequest = 0; let detailRequest = 0;
  const current = (owner: string) => useAuthStore.getState().user?.id === owner;
  const assertOwner = (owner: string) => { if (!current(owner)) throw new Error("Phiên đăng nhập đã thay đổi."); };
  return {
    async load(owner) {
      if (!current(owner)) return;
      const request = ++listRequest;
      set((state) => ({ ownerId: owner, items: state.ownerId === owner ? state.items : undefined, error: undefined }));
      try { const items = await receivableService.list(); if (request === listRequest && current(owner)) set({ items }); }
      catch (error) { if (request === listRequest && current(owner)) set({ error: getErrorMessage(error, "Không thể tải khoản cho vay.") }); }
    },
    async loadDetail(owner, id) {
      if (!current(owner)) return;
      const request = ++detailRequest; set({ detail: { ownerId: owner, id } });
      try { const data = await receivableService.detail(id); if (request === detailRequest && current(owner)) set({ detail: { ownerId: owner, id, data } }); }
      catch (error) { if (request === detailRequest && current(owner)) set({ detail: { ownerId: owner, id, error: getErrorMessage(error, "Không thể tải chi tiết khoản cho vay.") } }); }
    },
    async createItem(owner, input) { assertOwner(owner); await receivableService.create(input); if (current(owner)) void get().load(owner); },
    async updateItem(owner, id, input) { assertOwner(owner); await receivableService.update(id, input); if (current(owner)) { void get().load(owner); void get().loadDetail(owner, id); } },
    async repay(owner, id, input) { assertOwner(owner); await receivableService.repay(id, input); if (current(owner)) { void get().load(owner); void get().loadDetail(owner, id); } },
    async remove(owner, id) { assertOwner(owner); await receivableService.remove(id); if (current(owner)) { set({ detail: undefined }); void get().load(owner); } },
  };
});
