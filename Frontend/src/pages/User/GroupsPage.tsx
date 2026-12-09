import { useEffect, useState } from "react";
import { AppSidebar } from "@/components/app-sidebar";


import GroupListSidebar from "@/components/group/GroupListSidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useGroupStore } from "@/stores/useGroupStore";
import GroupDetailPanel from "@/components/group/content/GroupDetailPanel";
import { CreateGroupDialog } from "@/components/group/dialog/createGroup";
import { JoinGroupDialog } from "@/components/group/dialog/JoinGroupDialog";
import { PaymentInfoDialog } from "@/components/group/dialog/PaymentInfoDialog";
import { CreateExpenseDialog } from "@/components/group/dialog/CreateExpenseDialog";
import { CreateSettlementDialog } from "@/components/group/dialog/CreateSettlementDialog";
import { ConfirmSettlementDialog } from "@/components/group/dialog/onfirmSettlementDialog";

export default function GroupsPage() {
  const {
    groups,
    selectedGroup,
    balances,
    expenses,
    settlements,
    pendingRequests,
    latestInvitation,
    loadingGroups,
    loadingDetail,
    submitting,
    fetchGroups,
    selectGroup,
    createGroup,
    createInvitation,
    revokeInvitation,
    requestJoin,
    reviewJoinRequest,
    updatePaymentInfo,
    leaveGroup,
    removeMember,
    createExpense,
    voidExpense,
    createSettlement,
    reviewSettlement,
  } = useGroupStore();

  const [openCreateGroup, setOpenCreateGroup] = useState(false);
  const [openJoinGroup, setOpenJoinGroup] = useState(false);
  const [openPaymentInfo, setOpenPaymentInfo] = useState(false);
  const [openCreateExpense, setOpenCreateExpense] = useState(false);
  const [settlementPreset, setSettlementPreset] = useState<{
    open: boolean;
    preset?: { toMemberId: string; amount: number; vietQrUrl?: string | null } | null;
  }>({ open: false, preset: null });
  const [confirmSettlementId, setConfirmSettlementId] = useState<string | null>(null);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex h-screen min-w-0 flex-col overflow-hidden bg-background">
        <DashboardHeader />

        <div className="shrink-0 border-b border-border bg-card px-4 py-3 md:px-6">
          <div className="mx-auto max-w-7xl">
            <h1 className="text-lg font-bold text-foreground">Chi tiêu nhóm</h1>
            <p className="text-xs text-muted-foreground">
              Chia tiền nhóm, theo dõi công nợ ròng, quét VietQR và đồng bộ ví khi xác nhận hoàn trả
            </p>
          </div>
        </div>

        <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6 lg:overflow-hidden">
          <div className="mx-auto grid h-full max-w-7xl grid-cols-1 gap-5 lg:grid-cols-12">
            <GroupListSidebar
              groups={groups}
              selectedGroupId={selectedGroup?.id}
              loading={loadingGroups}
              onSelect={selectGroup}
              onOpenCreate={() => setOpenCreateGroup(true)}
              onOpenJoin={() => setOpenJoinGroup(true)}
            />

            <GroupDetailPanel
              group={selectedGroup}
              balances={balances}
              expenses={expenses}
              settlements={settlements}
              pendingRequests={pendingRequests}
              latestInvitation={latestInvitation}
              loading={loadingDetail}
              submitting={submitting}
              onCreateInvitation={() => selectedGroup && createInvitation(selectedGroup.id)}
              onRevokeInvitation={() => selectedGroup && revokeInvitation(selectedGroup.id)}
              onOpenPaymentInfo={() => setOpenPaymentInfo(true)}
              onOpenCreateExpense={() => setOpenCreateExpense(true)}
              onOpenSettlement={(preset) => setSettlementPreset({ open: true, preset: preset ?? null })}
              onVoidExpense={(expenseId) => selectedGroup && voidExpense(selectedGroup.id, expenseId)}
              onOpenConfirmSettlement={(settlementId) => setConfirmSettlementId(settlementId)}
              onReviewSettlement={(settlementId, status) =>
                selectedGroup && reviewSettlement(selectedGroup.id, settlementId, status)
              }
              onReviewJoin={(requestId, decision) =>
                selectedGroup && reviewJoinRequest(selectedGroup.id, requestId, decision)
              }
              onLeaveGroup={() => selectedGroup && leaveGroup(selectedGroup.id)}
              onRemoveMember={(memberId) => selectedGroup && removeMember(selectedGroup.id, memberId)}
            />
          </div>
        </main>

        <CreateGroupDialog open={openCreateGroup} onOpenChange={setOpenCreateGroup} onSubmit={createGroup} />
        <JoinGroupDialog open={openJoinGroup} onOpenChange={setOpenJoinGroup} onJoin={requestJoin} />

        {selectedGroup && (
          <>
            <PaymentInfoDialog
              open={openPaymentInfo}
              onOpenChange={setOpenPaymentInfo}
              onSubmit={(data) => updatePaymentInfo(selectedGroup.id, data)}
            />
            <CreateExpenseDialog
              open={openCreateExpense}
              onOpenChange={setOpenCreateExpense}
              members={balances?.balances ?? []}
              onSubmit={(data) => createExpense(selectedGroup.id, data)}
            />
            <CreateSettlementDialog
              open={settlementPreset.open}
              onOpenChange={(open) => setSettlementPreset((prev) => ({ ...prev, open }))}
              members={balances?.balances ?? []}
              preset={settlementPreset.preset}
              onSubmit={(data) => createSettlement(selectedGroup.id, data)}
            />
            <ConfirmSettlementDialog
              open={confirmSettlementId !== null}
              onOpenChange={(open) => !open && setConfirmSettlementId(null)}
              onConfirm={async (toWalletId) => {
                if (!confirmSettlementId) return false;
                return reviewSettlement(selectedGroup.id, confirmSettlementId, "CONFIRMED", toWalletId);
              }}
            />
          </>
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}