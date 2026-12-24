import { createStore } from "zustand";
import { toast } from "sonner";
import { groupLabels, type DebtGroup } from "@/components/savings/debtHelpers";

interface LedgerView {
  activeTab: string;
  typeFilter: "ALL" | DebtGroup;
  search: string;
  order: string;
  page: number;
  receivableSearch: string;
  receivableStatus: string;
  receivablePage: number;
  completedFilter: "all" | "debt" | "receivable";
  completedSearch: string;
  completedPage: number;
}

interface LedgerState extends LedgerView {
  groups: Record<string, DebtGroup>;
  changeGroup: (id: string, group: DebtGroup) => void;
  setView: (patch: Partial<LedgerView>) => void;
}

function readGroups(ownerId?: string): Record<string, DebtGroup> {
  if (!ownerId) return {};
  try {
    const value: unknown = JSON.parse(localStorage.getItem("debt-groups:" + ownerId) || "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([, group]) =>
      typeof group === "string" && Object.hasOwn(groupLabels, group)
    )) as Record<string, DebtGroup>;
  } catch {
    return {};
  }
}

// One instance per mounted ledger. Only the user's group assignments persist.
export function createDebtLedgerStore(ownerId?: string) {
  return createStore<LedgerState>((set, get) => ({
    activeTab: "payable",
    typeFilter: "ALL",
    search: "",
    order: "date",
    page: 1,
    receivableSearch: "",
    receivableStatus: "ALL",
    receivablePage: 1,
    completedFilter: "all",
    completedSearch: "",
    completedPage: 1,
    setView: patch => set(patch),
    groups: readGroups(ownerId),
    changeGroup(id, group) {
      if (!ownerId) return;
      const groups = { ...get().groups, [id]: group };
      try {
        localStorage.setItem("debt-groups:" + ownerId, JSON.stringify(groups));
        set({ groups });
      } catch {
        toast.error("Không thể lưu nhóm khoản nợ trên thiết bị này.");
      }
    },
  }));
}
