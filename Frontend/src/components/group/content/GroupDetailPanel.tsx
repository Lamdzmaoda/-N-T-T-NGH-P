import { useMemo } from "react";
import type { GroupState } from "@/types/store";
import {
  Check,
  Copy,
  Ellipsis,
  Link2,
  LogOut,
  Pencil,
  Plus,
  QrCode,
  Receipt,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type {
  ExpenseGroup,
  ExpenseGroupInvitation,
  ExpenseGroupMember,
  GroupBalancesResponse,
  GroupMessage,
  GroupReviewDecision,
  GroupSettlementStatus,
} from "@/types/group";
import { GroupChatTab } from "./GroupChatTab";
import { useAuthStore } from "@/stores/useAuthStore";
import { UserAvatar } from "@/components/auth/UserAvatar";
import { SettlementQrDialog } from "../dialog/SettlementQrDialog";
import { FamilyPanel } from "./FamilyPanel";
import { HistoryFooter } from "./HistoryFooter";

interface GroupDetailPanelProps {
  group: ExpenseGroup | null;
  balances: GroupBalancesResponse | null;
  expenses: GroupState["expenses"];
  settlements: GroupState["settlements"];
  historyLoading: boolean;
  loadHistory: GroupState["loadHistory"];
  pendingRequests: ExpenseGroupMember[];
  latestInvitation: ExpenseGroupInvitation | null;
  loading: boolean;
  submitting: boolean;
  messages: GroupMessage[];
  sendingMessage: boolean;
  hasMoreMessages?: boolean;
  loadingMoreMessages?: boolean;
  onLoadMoreMessages?: () => void;
  onOpenInviteFriend: () => void;
  onSendMessage: (content: string, file?: File | null) => Promise<boolean>;
  onCreateInvitation: () => void;
  onRevokeInvitation: () => void;
  onOpenPaymentInfo: () => void;
  onOpenCreateExpense: () => void;
  onOpenRenameGroup: () => void;
  onDeleteGroup: () => void;

  onOpenSettlement: (preset?: {
    toMemberId: string;
    amount: number;
    vietQrUrl?: string | null;
  }) => void;
  onVoidExpense: (expenseId: string) => void;
  onOpenConfirmSettlement: (settlementId: string) => void;
  onReviewSettlement: (
    settlementId: string,
    status: GroupSettlementStatus,
  ) => void;
  onReviewJoin: (requestId: string, decision: GroupReviewDecision) => void;
  onLeaveGroup: () => void;
  onRemoveMember: (memberId: string) => void;
}

const statusLabel: Record<GroupSettlementStatus, string> = {
  PENDING: "Chờ duyệt",
  CONFIRMED: "Đã xác nhận",
  REJECTED: "Từ chối",
  CANCELLED: "Đã hủy",
};
const tabClass = "h-10 min-w-0 rounded-md px-1 text-center leading-tight whitespace-normal data-active:bg-primary data-active:text-primary-foreground dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground";


export default function GroupDetailPanel({
  group,
  balances,
  expenses: expensePage,
  settlements: settlementPage,
  historyLoading,
  loadHistory,
  pendingRequests,
  latestInvitation,
  loading,
  submitting,
  messages,
  sendingMessage,
  hasMoreMessages,
  loadingMoreMessages,
  onLoadMoreMessages,
  onOpenInviteFriend,
  onSendMessage,
  onCreateInvitation,
  onRevokeInvitation,
  onOpenPaymentInfo,
  onOpenCreateExpense,
  onOpenSettlement,
  onVoidExpense,
  onOpenConfirmSettlement,
  onReviewSettlement,
  onReviewJoin,
  onLeaveGroup,
  onRemoveMember,
  onOpenRenameGroup,
  onDeleteGroup,
}: GroupDetailPanelProps) {
  const currentUserId = useAuthStore((s) => s.user?.id);

  const myMemberId = useMemo(
    () =>
      balances?.balances.find((b) => b.userId === currentUserId)?.memberId ??
      null,
    [balances, currentUserId],
  );

  const mySuggestions = useMemo(() => {
    const all = balances?.suggestions ?? [];
    if (!myMemberId) return [];
    return all.filter(
      (s) => s.fromMemberId === myMemberId || s.toMemberId === myMemberId,
    );
  }, [balances, myMemberId]);
  const memberNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of balances?.balances ?? []) {
      map.set(b.memberId, b.displayName);
    }
    return map;
  }, [balances]);

  const myBalance = useMemo(
    () => balances?.balances.find((b) => b.memberId === myMemberId) ?? null,
    [balances, myMemberId],
  );

  const totalSpent = balances?.totalSpent ?? 0;
  const totalOutstanding = balances?.totalOutstanding ?? 0;
  const totalConfirmedSettled = balances?.totalConfirmedSettled ?? 0;

  const expenses = expensePage.items;
  const settlements = settlementPage.items;
  if (loading) {
    return (
      <section className="flex min-h-0 min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-3 lg:col-span-8 lg:p-5">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-3.5 w-20" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="size-10 rounded-lg" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
        <Skeleton className="min-h-0 flex-1 w-full rounded-lg" />
      </section>
    );
  }
  if (!group) {
    return (
      <section className="flex min-h-0 flex-col items-center justify-center rounded-xl border border-border bg-card p-8 text-center lg:col-span-8">
        <Receipt className="mb-2 h-10 w-10 text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">
          Chọn một nhóm bên trái để xem sổ chi tiêu
        </p>
      </section>
    );
  }
  const family = group.groupType === "FAMILY_FINANCE";

  const copyToken = async (token: string) => {
    await navigator.clipboard.writeText(token);
    toast.success("Đã sao chép mã mời.");
  };

  return (
    <section className="flex min-h-0 min-w-0 flex-col gap-2 overflow-hidden rounded-xl border border-border bg-card p-3 lg:col-span-8 lg:gap-4 lg:p-5">
      {/* Header cố định */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border pb-2 lg:pb-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5">
          <h2 className="line-clamp-2 text-lg font-bold wrap-anywhere text-foreground" title={group.name}>{group.name}</h2>
          {group.owner && <Badge variant="secondary" className="rounded-full">Chủ nhóm</Badge>}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {!family && (
            <Button type="button" className="h-10 rounded-lg px-2.5" onClick={onOpenCreateExpense}>
              <Plus data-icon="inline-start" aria-hidden="true" />
              Thêm khoản chi
            </Button>
          )}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger aria-label="Quản lý nhóm" render={<Button type="button" variant="outline" size="icon" className="size-10 rounded-lg" />}>
              <Ellipsis aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-lg p-1">
              {!family && (
                <DropdownMenuItem className="min-h-10 rounded-md" onClick={onOpenPaymentInfo}>
                  <QrCode aria-hidden="true" /> VietQR của tôi
                </DropdownMenuItem>
              )}
              {group.owner ? (
                <>
                  <DropdownMenuItem className="min-h-10 rounded-md" onClick={onOpenRenameGroup}>
                    <Pencil aria-hidden="true" /> Đổi tên nhóm
                  </DropdownMenuItem>
                  <DropdownMenuItem className="min-h-10 rounded-md" disabled={submitting} onClick={onCreateInvitation}>
                    <Link2 aria-hidden="true" /> Tạo mã mời
                  </DropdownMenuItem>
                  <DropdownMenuItem className="min-h-10 rounded-md" onClick={onOpenInviteFriend}>
                    <UserCheck aria-hidden="true" /> Mời bạn
                  </DropdownMenuItem>
                  <DropdownMenuItem className="min-h-10 rounded-md" disabled={submitting} onClick={onRevokeInvitation}>
                    <X aria-hidden="true" /> Thu hồi mã
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="min-h-10 rounded-md" variant="destructive" disabled={submitting} onClick={() => {
                    if (window.confirm(`Bạn chắc chắn muốn giải tán nhóm "${group.name}"?`)) onDeleteGroup();
                  }}>
                    <Trash2 aria-hidden="true" /> Giải tán
                  </DropdownMenuItem>
                </>
              ) : (
                <DropdownMenuItem className="min-h-10 rounded-md" variant="destructive" disabled={submitting} onClick={() => {
                  if (!family || window.confirm("Bạn sẽ mất quyền truy cập sổ gia đình. Nhóm vẫn giữ các khoản đã chia sẻ tại thời điểm bạn rời nhóm. Những thay đổi sau đó trong ví cá nhân sẽ không cập nhật vào sổ. Bạn muốn rời nhóm?")) onLeaveGroup();
                }}>
                  <LogOut aria-hidden="true" /> Rời nhóm
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {!family && (
        <dl aria-label="Tổng quan chi tiêu nhóm" className="grid shrink-0 grid-cols-2 overflow-hidden rounded-lg border border-border bg-muted/30 sm:grid-cols-4">
          <div className="min-w-0 border-r border-b border-border bg-primary/10 px-2.5 py-1.5 sm:border-b-0 sm:px-3 sm:py-2">
            <dt className="text-xs text-muted-foreground">Còn phải trả</dt>
            <dd className="text-sm font-bold wrap-anywhere text-primary tabular-nums">
              {totalOutstanding.toLocaleString("vi-VN")} ₫
            </dd>
          </div>
          <div className="min-w-0 border-b border-border px-2.5 py-1.5 sm:border-r sm:border-b-0 sm:px-3 sm:py-2">
            <dt className="text-xs text-muted-foreground">Tổng chi nhóm</dt>
            <dd className="text-sm font-semibold wrap-anywhere text-foreground tabular-nums">
              {totalSpent.toLocaleString("vi-VN")} ₫
            </dd>
          </div>
          <div className="min-w-0 border-r border-border px-2.5 py-1.5 sm:px-3 sm:py-2">
            <dt className="text-xs text-muted-foreground">Đã hoàn trả</dt>
            <dd className="text-sm font-semibold wrap-anywhere text-foreground tabular-nums">
              {totalConfirmedSettled.toLocaleString("vi-VN")} ₫
            </dd>
          </div>
          <div className="min-w-0 px-2.5 py-1.5 sm:px-3 sm:py-2">
            <dt className="text-xs text-muted-foreground">Thành viên</dt>
            <dd className="text-sm font-semibold text-foreground tabular-nums">
              {(balances?.balances ?? []).length} người
            </dd>
          </div>
        </dl>
      )}
      {latestInvitation && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs">
          <span className="truncate font-mono text-foreground">
            Mã mời: {latestInvitation.token}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => copyToken(latestInvitation.token)}
          >
            <Copy className="mr-1 h-3 w-3" />
            Sao chép
          </Button>
        </div>
      )}

      {/* Nội dung Tab cuộn độc lập */}
      <Tabs
        key={group.id}
        defaultValue={family ? "family" : "balances"}
        className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 lg:gap-3"
      >
        <TabsList aria-label="Nội dung nhóm" className={cn(
          "grid w-full min-w-0 shrink-0 gap-0.5 rounded-lg bg-muted p-0.5 group-data-horizontal/tabs:h-12 lg:flex lg:w-fit",
          family ? (group.owner ? "grid-cols-3" : "grid-cols-2") : (group.owner ? "grid-cols-5" : "grid-cols-4"),
        )}>
          <TabsTrigger value="chat" className={tabClass}>Thảo luận ({messages.length})</TabsTrigger>
          {family ? <TabsTrigger value="family" className={tabClass}>Gia đình</TabsTrigger> : <>
            <TabsTrigger value="balances" className={tabClass}><span>Công nợ<span className="hidden lg:inline"> &amp; Gợi ý</span></span></TabsTrigger>
            <TabsTrigger value="expenses" className={tabClass}>
              Khoản chi ({expensePage.totalElements})
            </TabsTrigger>
            <TabsTrigger value="settlements" className={tabClass}>
              Hoàn trả ({settlementPage.totalElements})
            </TabsTrigger>
          </>}
          {group.owner && (
            <TabsTrigger value="requests" className={tabClass}>
              Chờ duyệt ({pendingRequests.length})
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="chat" className="min-h-0 flex-1 overflow-hidden">
          <GroupChatTab
            messages={messages}
            sending={sendingMessage}
            hasMore={hasMoreMessages}
            loadingMore={loadingMoreMessages}
            onLoadMore={onLoadMoreMessages}
            onSend={onSendMessage}
          />
        </TabsContent>
        {family ? (
          <TabsContent value="family" className="relative min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain lg:overflow-hidden">
            <FamilyPanel key={group.id} group={group} submitting={submitting} onRemove={onRemoveMember} />
          </TabsContent>
        ) : <>
          <TabsContent
            value="balances"
            className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain pr-1"
          >
            <div className="flex min-w-0 flex-col gap-3">
              <Card size="sm" className="gap-2 rounded-lg border border-border ring-0">
                <CardHeader>
                  <CardTitle><h3 className="text-sm">Công nợ theo thành viên</h3></CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  {(balances?.balances ?? []).map((b) => {
                    const paid = b.paidAmount ?? 0;
                    const share = b.shareAmount ?? 0;
                    const sent = b.sentAmount ?? 0;
                    const received = b.receivedAmount ?? 0;
                    const pendingSent = b.pendingSentAmount ?? 0;
                    const pendingReceived = b.pendingReceivedAmount ?? 0;

                    return (
                      <article
                        key={b.memberId}
                        className="grid min-w-0 gap-1.5 rounded-lg border border-border px-2.5 py-2 text-sm"
                      >
                        <div className="grid min-w-0 grid-cols-5 items-center gap-2">
                          <div className="col-span-3 flex min-w-0 items-center gap-2">
                            <UserAvatar
                              src={b.avatarUrl}
                              name={b.displayName}
                              size="sm"
                              className="shrink-0"
                            />
                            <h4 className="min-w-0 font-semibold wrap-anywhere text-foreground">
                              {b.displayName}
                            </h4>
                          </div>
                          <div className="col-span-2 min-w-0 text-right">
                            <span
                              className={cn(
                                "block font-bold wrap-anywhere tabular-nums",
                                b.netAmount > 0 && "text-primary",
                                b.netAmount < 0 && "text-destructive",
                                b.netAmount === 0 && "text-muted-foreground",
                              )}
                            >
                              {b.netAmount > 0 ? "+" : ""}
                              {b.netAmount.toLocaleString("vi-VN")} ₫
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {b.netAmount > 0
                                ? "Được nhận lại"
                                : b.netAmount < 0
                                  ? "Cần trả"
                                  : "Đã tất toán"}
                            </span>
                          </div>
                        </div>
                        <dl className="flex min-w-0 flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                          <div><dt className="inline">Đã chi </dt><dd className="inline tabular-nums">{paid.toLocaleString("vi-VN")} ₫</dd></div>
                          <div><dt className="inline">Phần chịu </dt><dd className="inline tabular-nums">{share.toLocaleString("vi-VN")} ₫</dd></div>
                          {sent > 0 && <div><dt className="inline">Đã trả </dt><dd className="inline tabular-nums">{sent.toLocaleString("vi-VN")} ₫</dd></div>}
                          {received > 0 && <div><dt className="inline">Đã nhận hoàn trả </dt><dd className="inline tabular-nums">{received.toLocaleString("vi-VN")} ₫</dd></div>}
                        </dl>
                        {(pendingSent > 0 || pendingReceived > 0) && (
                          <ul className="space-y-0.5 rounded-md bg-primary/10 px-2 py-1 text-xs font-medium wrap-anywhere text-primary tabular-nums">
                            {pendingSent > 0 && <li>Đang chờ xác nhận trả {pendingSent.toLocaleString("vi-VN")} ₫</li>}
                            {pendingReceived > 0 && <li>Đang chờ xác nhận nhận {pendingReceived.toLocaleString("vi-VN")} ₫</li>}
                          </ul>
                        )}
                        {group.owner &&
                            b.memberId !== myMemberId &&
                            b.netAmount === 0 &&
                            pendingSent === 0 &&
                            pendingReceived === 0 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => onRemoveMember(b.memberId)}
                                className="size-10 justify-self-end rounded-lg"
                                aria-label={`Xóa ${b.displayName} khỏi nhóm`}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                              </Button>
                            )}
                      </article>
                    );
                  })}
                </CardContent>
              </Card>

              <Card size="sm" className="gap-2 rounded-lg border border-border ring-0">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm">
                    Gợi ý thanh toán tối ưu
                  </CardTitle>
                  {(myBalance?.netAmount ?? 0) < 0 &&
                    (myBalance?.netAmount ?? 0) +
                      (myBalance?.pendingSentAmount ?? 0) <
                      0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenSettlement()}
                      >
                        Tạo hoàn trả
                      </Button>
                    )}
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  {mySuggestions.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      {(myBalance?.pendingSentAmount ?? 0) > 0 ||
                      (myBalance?.pendingReceivedAmount ?? 0) > 0
                        ? "Khoản hoàn trả của bạn đang chờ xác nhận ở tab Hoàn trả."
                        : (balances?.totalOutstanding ?? 0) === 0
                          ? "Cả nhóm đã tất toán hết công nợ."
                          : "Bạn không có khoản cần trả hoặc nhận lại nào."}
                    </p>
                  ) : (
                    mySuggestions.map((s, idx) => {
                      const isPayer = s.fromMemberId === myMemberId;
                      return (
                        <div
                          key={`${s.fromMemberId}-${s.toMemberId}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm"
                        >
                          <span className="text-foreground">
                            <strong>
                              {memberNameMap.get(s.fromMemberId) ??
                                s.fromMemberId}
                            </strong>{" "}
                            trả{" "}
                            <strong>
                              {memberNameMap.get(s.toMemberId) ?? s.toMemberId}
                            </strong>
                            :{" "}
                            <span className="font-semibold text-primary">
                              {s.amount.toLocaleString("vi-VN")} ₫
                            </span>
                          </span>
                          {isPayer ? (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() =>
                                onOpenSettlement({
                                  toMemberId: s.toMemberId,
                                  amount: s.amount,
                                  vietQrUrl: s.vietQrUrl,
                                })
                              }
                            >
                              Thanh toán {s.vietQrUrl ? "/ QR" : ""}
                            </Button>
                          ) : (
                            <Badge variant="secondary">Chờ nhận tiền</Badge>
                        )}
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent
            value="expenses"
            className="relative min-h-0 flex-1 overflow-hidden"
          >
            <div className="absolute inset-0 flex min-h-0 flex-col">
              <div
                key={`${group.id}-${expensePage.page}-${expensePage.size}`}
                aria-busy={historyLoading}
                className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1"
              >
                {expenses.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Chưa có khoản chi nào trong nhóm.
                  </p>
                ) : (
                  expenses.map((exp) => (
                    <div
                      key={exp.id}
                      className={cn(
                        "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm",
                        exp.deleted && "bg-muted/20 opacity-65",
                      )}
                    >
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "font-semibold text-foreground",
                              exp.deleted && "line-through text-muted-foreground",
                            )}
                          >
                            {exp.name}
                          </span>
                          {exp.deleted && <Badge variant="outline">Đã hủy</Badge>}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          Người trả:{" "}
                          {exp.payerDisplayName ??
                            memberNameMap.get(exp.payerMemberId) ??
                            exp.payerMemberId}{" "}
                          • {exp.spentOn} •{" "}
                          {exp.splitMode === "EQUAL" ? "Chia đều" : "Tùy chỉnh"} (
                          {exp.shares.length} người)
                        </span>
                        {exp.deleted && exp.voidedByDisplayName && (
                          <span className="text-xs text-destructive">
                            Đã hủy bởi {exp.voidedByDisplayName}
                            {exp.voidedAt
                              ? ` lúc ${new Date(exp.voidedAt).toLocaleString(
                                  "vi-VN",
                                  {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    day: "2-digit",
                                    month: "2-digit",
                                  },
                                )}`
                              : ""}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "font-semibold text-foreground",
                            exp.deleted && "line-through text-muted-foreground",
                          )}
                        >
                          {exp.amount.toLocaleString("vi-VN")} ₫
                        </span>
                        {!exp.deleted &&
                          (exp.canVoid ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={submitting}
                              onClick={() => onVoidExpense(exp.id)}
                              title="Hủy khoản chi"
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          ) : (
                            totalConfirmedSettled > 0 && (
                              <Badge variant="secondary">Đã chốt sổ</Badge>
                            )
                          ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
              <HistoryFooter
                data={expensePage}
                disabled={historyLoading || submitting}
                onChange={(page, size) => void loadHistory("expenses", page, size)}
              />
            </div>
          </TabsContent>

          <TabsContent
            value="settlements"
            className="relative min-h-0 flex-1 overflow-hidden"
          >
            <div className="absolute inset-0 flex min-h-0 flex-col">
              <div
                key={`${group.id}-${settlementPage.page}-${settlementPage.size}`}
                aria-busy={historyLoading}
                className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1"
              >

                {settlements.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Chưa có yêu cầu hoàn trả nào.
                  </p>
                ) : (
                  settlements.map((st) => {
                    const isSender = st.fromMemberId === myMemberId;
                    const isReceiver = st.toMemberId === myMemberId;
                    return (
                      <div
                        key={st.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm"
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="text-foreground">
                            <strong>
                              {st.fromDisplayName ??
                                memberNameMap.get(st.fromMemberId) ??
                                st.fromMemberId}
                            </strong>{" "}
                            -&gt;{" "}
                            <strong>
                              {st.toDisplayName ??
                                memberNameMap.get(st.toMemberId) ??
                                st.toMemberId}
                            </strong>
                            :{" "}
                            <span className="font-semibold">
                              {st.amount.toLocaleString("vi-VN")} ₫
                            </span>
                          </span>
                          <span className="text-xs text-muted-foreground">
                            Trạng thái: {statusLabel[st.status]}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {isSender && (
                            <SettlementQrDialog
                              settlement={st}
                              receiverName={
                                st.toDisplayName ??
                                memberNameMap.get(st.toMemberId) ??
                                "Thành viên"
                              }
                            />
                          )}
                          {st.status === "PENDING" && isReceiver && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                disabled={submitting}
                                onClick={() => onOpenConfirmSettlement(st.id)}
                              >
                                <Check className="mr-1 h-3.5 w-3.5" />
                                Xác nhận
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={submitting}
                                onClick={() =>
                                  onReviewSettlement(st.id, "REJECTED")
                                }
                              >
                                Từ chối
                              </Button>
                            </>
                          )}
                          {st.status === "PENDING" && isSender && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={submitting}
                              onClick={() => onReviewSettlement(st.id, "CANCELLED")}
                            >
                              <X className="mr-1 h-3.5 w-3.5" />
                              Hủy yêu cầu
                            </Button>
                          )}
                          {st.status !== "PENDING" && (
                            <Badge
                              variant={
                                st.status === "CONFIRMED" ? "default" : "secondary"
                              }
                            >
                              {statusLabel[st.status]}
                            </Badge>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <HistoryFooter
                data={settlementPage}
                disabled={historyLoading || submitting}
                onChange={(page, size) => void loadHistory("settlements", page, size)}
              />
            </div>
          </TabsContent>
        </>}

      
        {group.owner && (
          <TabsContent
            value="requests"
            className="min-h-0 flex-1 overflow-y-auto pr-1"
          >
            <div className="flex flex-col gap-2">
              {pendingRequests.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Không có yêu cầu nào đang chờ duyệt.
                </p>
              ) : (
                pendingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm"
                  >
                    <span className="font-medium text-foreground">
                      {req.displayName}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        disabled={submitting}
                        onClick={() => onReviewJoin(req.id, "APPROVE")}
                      >
                        <UserCheck className="mr-1 h-3.5 w-3.5" />
                        Duyệt
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={submitting}
                        onClick={() => onReviewJoin(req.id, "REJECT")}
                      >
                        <UserX className="mr-1 h-3.5 w-3.5" />
                        Từ chối
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>
        )}
      </Tabs>
    </section>
  );
}
