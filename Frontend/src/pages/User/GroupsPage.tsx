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
import { webSocketService } from "@/services/WebSocketService";
import type { GroupMessage } from "@/types/group";
import { FriendsModal } from "@/components/group/dialog/FriendsModal";
import { InviteFriendDialog } from "@/components/group/dialog/InviteFriendDialog";
import { useFriendStore } from "@/stores/useFriendStore";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Users } from "lucide-react";
import { RenameGroupDialog } from "@/components/group/dialog/RenameGroupDialog";
import { useAuthStore } from "@/stores/useAuthStore";

export default function GroupsPage() {
  const {
    groups,
    selectedGroup,
    balances,
    expenses,
    settlements,
    loadHistory,
    historyLoading,
    pendingRequests,
    latestInvitation,
    loadingGroups,
    loadingDetail,
    submitting,
    messages,
    sendingMessage,
    receivedInvitations,
    hasMoreMessages,
    loadingMoreMessages,
    loadMoreMessages,
    fetchReceivedInvitations,
    respondToInvitation,
    inviteFriend,
    sendMessage,
    appendRealtimeMessage,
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
    renameGroup,
    deleteGroup,
    refreshGroupLedgerSilently
  } = useGroupStore();
  const currentUserId = useAuthStore((s) => s.user?.id);
  const { incomingRequests, fetchAll: fetchFriends } = useFriendStore();
  const [openFriendsModal, setOpenFriendsModal] = useState(false);
  const [openInviteFriend, setOpenInviteFriend] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [openCreateGroup, setOpenCreateGroup] = useState(false);
  const [openJoinGroup, setOpenJoinGroup] = useState(false);
  const [openPaymentInfo, setOpenPaymentInfo] = useState(false);
  const [openCreateExpense, setOpenCreateExpense] = useState(false);
  const [openRenameGroup, setOpenRenameGroup] = useState(false);
  const [settlementPreset, setSettlementPreset] = useState<{
    open: boolean;
    preset?: {
      toMemberId: string;
      amount: number;
      vietQrUrl?: string | null;
    } | null;
  }>({ open: false, preset: null });
  const [confirmSettlementId, setConfirmSettlementId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    fetchGroups();
    fetchFriends();
    fetchReceivedInvitations();
  }, [fetchGroups, fetchFriends, fetchReceivedInvitations]);
  useEffect(() => webSocketService.subscribeFamily(signal => {
    const state = useGroupStore.getState();
    if (signal.change === "CONNECTED") {
      if (state.selectedGroup?.groupType === "FAMILY_FINANCE") void state.fetchGroups();
      return;
    }
    if (signal.groupId !== state.selectedGroup?.id) return;
    if (signal.change === "ACCESS_REMOVED") {
      state.clearFamilyAccess(signal.groupId);
      void state.fetchGroups();
    } else if (signal.change === "MEMBERS") {
      void state.refreshGroupLedgerSilently(signal.groupId);
    }
  }), []);

  useEffect(() => {
    if (!selectedGroup?.id) return;
    const groupId = selectedGroup.id;
    return webSocketService.subscribeGroupMessages(groupId, (payload) => {
      const msg = payload as GroupMessage;
      appendRealtimeMessage(msg);
      if (msg.systemMessage && msg.senderUserId !== currentUserId) {
        void refreshGroupLedgerSilently(groupId);
      }
    });
  }, [selectedGroup?.id, currentUserId, appendRealtimeMessage, refreshGroupLedgerSilently]);
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex h-screen min-w-0 flex-col overflow-hidden bg-background">
        <DashboardHeader />

        <div className="shrink-0 border-b border-border bg-card px-3 py-2 md:px-6 md:py-3">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="min-w-0">
              {showDetail && selectedGroup && (
                <Button type="button" variant="ghost" className="h-10 rounded-lg px-2 lg:hidden" onClick={() => setShowDetail(false)}>
                  <ArrowLeft data-icon="inline-start" aria-hidden="true" /> Danh sách nhóm
                </Button>
              )}
              <div className={showDetail && selectedGroup ? "max-lg:sr-only" : undefined}>
                <h1 className="text-lg font-bold text-foreground">Chi tiêu nhóm</h1>
                <p className="hidden text-xs text-muted-foreground lg:block">Chia tiền với bạn bè hoặc theo dõi ngân sách gia đình.</p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-10 shrink-0 rounded-lg"
              onClick={() => setOpenFriendsModal(true)}
            >
              <Users className="mr-1.5 h-4 w-4" />
              Bạn bè
              {incomingRequests.length > 0
                ? ` (${incomingRequests.length})`
                : ""}
            </Button>
          </div>
        </div>

        <main className="min-h-0 flex-1 overflow-hidden p-2 md:p-4">
          <div className="mx-auto grid h-full max-w-7xl grid-cols-1 grid-rows-1 gap-3 lg:grid-cols-12">
            <div className={showDetail && selectedGroup ? "hidden lg:contents" : "contents"}>
            <GroupListSidebar
              receivedInvitations={receivedInvitations}
              submitting={submitting}
              groups={groups}
              selectedGroupId={selectedGroup?.id}
              loading={loadingGroups}
              onRespondInvitation={respondToInvitation}
              onSelect={id => { setShowDetail(true); return selectGroup(id); }}
              onOpenCreate={() => setOpenCreateGroup(true)}
              onOpenJoin={() => setOpenJoinGroup(true)}
            />
            </div>
            <div className={showDetail && selectedGroup ? "contents" : "hidden lg:contents"}>
            <GroupDetailPanel
              group={selectedGroup}
              balances={balances}
              expenses={expenses}
              settlements={settlements}
              loadHistory={loadHistory}
              historyLoading={historyLoading}
              pendingRequests={pendingRequests}
              latestInvitation={latestInvitation}
              loading={loadingDetail}
              submitting={submitting}
              messages={messages}
              sendingMessage={sendingMessage}
              hasMoreMessages={hasMoreMessages}
              loadingMoreMessages={loadingMoreMessages}
              onLoadMoreMessages={() =>
                selectedGroup && loadMoreMessages(selectedGroup.id)
              }
              onOpenRenameGroup={() => setOpenRenameGroup(true)}
              onDeleteGroup={() =>
                selectedGroup && deleteGroup(selectedGroup.id)
              }
              onOpenInviteFriend={() => setOpenInviteFriend(true)}
              onSendMessage={(content, file) =>
                selectedGroup
                  ? sendMessage(selectedGroup.id, content, file)
                  : Promise.resolve(false)
              }
              onCreateInvitation={() =>
                selectedGroup && createInvitation(selectedGroup.id)
              }
              onRevokeInvitation={() =>
                selectedGroup && revokeInvitation(selectedGroup.id)
              }
              onOpenPaymentInfo={() => setOpenPaymentInfo(true)}
              onOpenCreateExpense={() => setOpenCreateExpense(true)}
              onOpenSettlement={(preset) =>
                setSettlementPreset({ open: true, preset: preset ?? null })
              }
              onVoidExpense={(expenseId) =>
                selectedGroup && voidExpense(selectedGroup.id, expenseId)
              }
              onOpenConfirmSettlement={(settlementId) =>
                setConfirmSettlementId(settlementId)
              }
              onReviewSettlement={(settlementId, status) =>
                selectedGroup &&
                reviewSettlement(selectedGroup.id, settlementId, status)
              }
              onReviewJoin={(requestId, decision) =>
                selectedGroup &&
                reviewJoinRequest(selectedGroup.id, requestId, decision)
              }
              onLeaveGroup={() => selectedGroup && leaveGroup(selectedGroup.id)}
              onRemoveMember={(memberId) =>
                selectedGroup && removeMember(selectedGroup.id, memberId)
              }
            />
            </div>
          </div>
        </main>

        <CreateGroupDialog
          open={openCreateGroup}
          onOpenChange={setOpenCreateGroup}
          onSubmit={async (name, type) => {
            const ok = await createGroup(name, type);
            if (ok) setShowDetail(true);
            return ok;
          }}
        />
        <JoinGroupDialog
          open={openJoinGroup}
          onOpenChange={setOpenJoinGroup}
          onJoin={requestJoin}
        />

        {selectedGroup && (
          <>
            {selectedGroup.groupType !== "FAMILY_FINANCE" && <>
              <PaymentInfoDialog
                open={openPaymentInfo}
                onOpenChange={setOpenPaymentInfo}
                initialValues={{
                  bankName: selectedGroup.myBankName ?? "",
                  bankAccount: selectedGroup.myBankAccount ?? "",
                  bankAccountName: selectedGroup.myBankAccountName ?? "",
                }}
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
                onOpenChange={(open) =>
                  setSettlementPreset((prev) => ({ ...prev, open }))
                }
                members={balances?.balances ?? []}
                preset={settlementPreset.preset}
                onSubmit={(data) => createSettlement(selectedGroup.id, data)}
              />
              <ConfirmSettlementDialog
                open={confirmSettlementId !== null}
                onOpenChange={(open) => !open && setConfirmSettlementId(null)}
                onConfirm={async (toWalletId) => {
                  if (!confirmSettlementId) return false;
                  return reviewSettlement(
                    selectedGroup.id,
                    confirmSettlementId,
                    "CONFIRMED",
                    toWalletId,
                  );
                }}
              />
            </>}
            <RenameGroupDialog
              open={openRenameGroup}
              onOpenChange={setOpenRenameGroup}
              currentName={selectedGroup.name}
              onSubmit={(name) => renameGroup(selectedGroup.id, name)}
            />
          </>
        )}
        <FriendsModal
          open={openFriendsModal}
          onOpenChange={setOpenFriendsModal}
        />
        {selectedGroup && (
          <InviteFriendDialog
            open={openInviteFriend}
            memberUserIds={(balances?.balances ?? []).map((b) => b.userId)}
            onOpenChange={setOpenInviteFriend}
            invitedUserIds={selectedGroup.invitedUserIds ?? []}
            submitting={submitting}
            onInvite={(friendUserId) =>
              inviteFriend(selectedGroup.id, friendUserId)
            }
          />
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}
