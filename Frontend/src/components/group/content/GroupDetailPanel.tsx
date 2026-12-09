import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Link2,
  LogOut,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type {
  ExpenseGroup,
  ExpenseGroupInvitation,
  ExpenseGroupMember,
  GroupBalancesResponse,
  GroupExpense,
  GroupReviewDecision,
  GroupSettlement,
  GroupSettlementStatus,
} from "@/types/group";

interface GroupDetailPanelProps {
  group: ExpenseGroup | null;
  balances: GroupBalancesResponse | null;
  expenses: GroupExpense[];
  settlements: GroupSettlement[];
  pendingRequests: ExpenseGroupMember[];
  latestInvitation: ExpenseGroupInvitation | null;
  loading: boolean;
  submitting: boolean;
  onCreateInvitation: () => void;
  onRevokeInvitation: () => void;
  onOpenPaymentInfo: () => void;
  onOpenCreateExpense: () => void;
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

export default function GroupDetailPanel({
  group,
  balances,
  expenses,
  settlements,
  pendingRequests,
  latestInvitation,
  loading,
  submitting,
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
}: GroupDetailPanelProps) {
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string | null>(null);

  const memberNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of balances?.balances ?? []) {
      map.set(b.memberId, b.displayName);
    }
    return map;
  }, [balances]);

  const totalSpent = useMemo(
    () => expenses.reduce((sum, exp) => sum + exp.amount, 0),
    [expenses],
  );

  const totalOutstanding = useMemo(
    () =>
      (balances?.balances ?? [])
        .filter((b) => b.netAmount > 0)
        .reduce((sum, b) => sum + b.netAmount, 0),
    [balances],
  );

  const totalConfirmedSettled = useMemo(
    () =>
      settlements
        .filter((s) => s.status === "CONFIRMED")
        .reduce((sum, s) => sum + s.amount, 0),
    [settlements],
  );

  const memberBreakdownMap = useMemo(() => {
    const map = new Map<
      string,
      { paid: number; share: number; sent: number; received: number }
    >();
    const ensure = (id: string) => {
      let item = map.get(id);
      if (!item) {
        item = { paid: 0, share: 0, sent: 0, received: 0 };
        map.set(id, item);
      }
      return item;
    };

    for (const exp of expenses) {
      ensure(exp.payerMemberId).paid += exp.amount;
      for (const s of exp.shares) {
        ensure(s.memberId).share += s.amount;
      }
    }
    for (const st of settlements) {
      if (st.status !== "CONFIRMED") continue;
      ensure(st.fromMemberId).sent += st.amount;
      ensure(st.toMemberId).received += st.amount;
    }
    return map;
  }, [expenses, settlements]);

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

  const copyToken = async (token: string) => {
    await navigator.clipboard.writeText(token);
    toast.success("Đã sao chép mã mời.");
  };

  return (
    <section className="flex min-h-0 flex-col gap-4 overflow-hidden rounded-xl border border-border bg-card p-5 shadow-xs lg:col-span-8">
      {/* Header cố định */}
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-foreground">{group.name}</h2>
            {group.owner && <Badge variant="secondary">Chủ nhóm</Badge>}
          </div>
          <p className="text-xs text-muted-foreground">
            Chủ nhóm: {group.ownerDisplayName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenPaymentInfo}
          >
            <QrCode className="mr-1.5 h-3.5 w-3.5" />
            VietQR của tôi
          </Button>
          {group.owner ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={submitting}
                onClick={onCreateInvitation}
              >
                <Link2 className="mr-1.5 h-3.5 w-3.5" />
                Tạo mã mời
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={submitting}
                onClick={onRevokeInvitation}
              >
                Thu hồi mã
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={submitting}
              onClick={onLeaveGroup}
            >
              <LogOut className="mr-1.5 h-3.5 w-3.5" />
              Rời nhóm
            </Button>
          )}
          <Button type="button" size="sm" onClick={onOpenCreateExpense}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Thêm khoản chi
          </Button>
        </div>
      </div>
    
      <div className="grid shrink-0 grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
          <p className="text-xs text-muted-foreground">Tổng chi tiêu nhóm</p>
          <p className="mt-0.5 text-base font-bold text-foreground">
            {totalSpent.toLocaleString("vi-VN")} ₫
          </p>
        </div>

        <div className="rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
          <p className="text-xs text-muted-foreground">Đã hoàn trả</p>
          <p className="mt-0.5 text-base font-bold text-foreground">
            {totalConfirmedSettled.toLocaleString("vi-VN")} ₫
          </p>
        </div>

        <div className="rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
          <p className="text-xs text-muted-foreground">Cần thanh toán thêm</p>
          <p className="mt-0.5 text-base font-bold text-primary">
            {totalOutstanding.toLocaleString("vi-VN")} ₫
          </p>
        </div>

        <div className="rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
          <p className="text-xs text-muted-foreground">Thành viên</p>
          <p className="mt-0.5 text-base font-bold text-foreground">
            {(balances?.balances ?? []).length} người
          </p>
        </div>
      </div>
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
        defaultValue="balances"
        className="flex min-h-0 flex-1 flex-col gap-3"
      >
        <TabsList className="shrink-0">
          <TabsTrigger value="balances">Công nợ &amp; Gợi ý</TabsTrigger>
          <TabsTrigger value="expenses">
            Khoản chi ({expenses.length})
          </TabsTrigger>
          <TabsTrigger value="settlements">
            Hoàn trả ({settlements.length})
          </TabsTrigger>
          {group.owner && (
            <TabsTrigger value="requests">
              Chờ duyệt ({pendingRequests.length})
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent
          value="balances"
          className="min-h-0 flex-1 overflow-y-auto pr-1"
        >
          <div className="flex flex-col gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Số dư công nợ ròng</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                                {(balances?.balances ?? []).map((b) => {
                  const detail = memberBreakdownMap.get(b.memberId) ?? {
                    paid: 0,
                    share: 0,
                    sent: 0,
                    received: 0,
                  };
                  return (
                    <div
                      key={b.memberId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2.5 text-sm"
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium text-foreground">
                          {b.displayName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          Đã chi: {detail.paid.toLocaleString("vi-VN")} ₫ • Phần chịu:{" "}
                          {detail.share.toLocaleString("vi-VN")} ₫
                          {detail.sent > 0 &&
                            ` • Đã trả: ${detail.sent.toLocaleString("vi-VN")} ₫`}
                          {detail.received > 0 &&
                            ` • Đã nhận hoàn trả: ${detail.received.toLocaleString("vi-VN")} ₫`}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex flex-col items-end">
                          <span
                            className={cn(
                              "font-semibold",
                              b.netAmount > 0 && "text-primary",
                              b.netAmount < 0 && "text-destructive",
                              b.netAmount === 0 && "text-muted-foreground"
                            )}
                          >
                            {b.netAmount > 0 ? "+" : ""}
                            {b.netAmount.toLocaleString("vi-VN")} ₫
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {b.netAmount > 0
                              ? "Được nhận lại"
                              : b.netAmount < 0
                                ? "Cần trả"
                                : "Đã tất toán"}
                          </span>
                        </div>

                        {group.owner && b.netAmount === 0 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => onRemoveMember(b.memberId)}
                            title="Xóa thành viên khỏi nhóm"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm">
                  Gợi ý thanh toán tối ưu
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenSettlement()}
                >
                  Tạo hoàn trả
                </Button>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {(balances?.suggestions ?? []).length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Cả nhóm đã tất toán hết công nợ.
                  </p>
                ) : (
                  balances!.suggestions.map((s, idx) => (
                    <div
                      key={`${s.fromMemberId}-${s.toMemberId}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm"
                    >
                      <span className="text-foreground">
                        <strong>
                          {memberNameMap.get(s.fromMemberId) ?? s.fromMemberId}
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
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent
          value="expenses"
          className="min-h-0 flex-1 overflow-y-auto pr-1"
        >
          <div className="flex flex-col gap-2">
            {expenses.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Chưa có khoản chi nào trong nhóm.
              </p>
            ) : (
              expenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-semibold text-foreground">
                      {exp.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Người trả:{" "}
                      {memberNameMap.get(exp.payerMemberId) ??
                        exp.payerMemberId}{" "}
                      • {exp.spentOn} • {exp.splitMode} ({exp.shares.length}{" "}
                      người)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">
                      {exp.amount.toLocaleString("vi-VN")} ₫
                    </span>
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
                  </div>
                </div>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent
          value="settlements"
          className="min-h-0 flex-1 overflow-y-auto pr-1"
        >
          <div className="flex flex-col gap-2">
            {qrPreviewUrl && (
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3">
                <img
                  src={qrPreviewUrl}
                  alt="VietQR"
                  className="h-36 w-36 rounded border border-border"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQrPreviewUrl(null)}
                >
                  Đóng QR
                </Button>
              </div>
            )}
            {settlements.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Chưa có yêu cầu hoàn trả nào.
              </p>
            ) : (
              settlements.map((st) => (
                <div
                  key={st.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-foreground">
                      <strong>
                        {memberNameMap.get(st.fromMemberId) ?? st.fromMemberId}
                      </strong>{" "}
                      -&gt;{" "}
                      <strong>
                        {memberNameMap.get(st.toMemberId) ?? st.toMemberId}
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
                    {st.vietQrUrl && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setQrPreviewUrl(st.vietQrUrl!)}
                      >
                        <QrCode className="mr-1 h-3.5 w-3.5" />
                        QR
                      </Button>
                    )}
                    {st.status === "PENDING" && (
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
                          onClick={() => onReviewSettlement(st.id, "REJECTED")}
                        >
                          Từ chối
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={submitting}
                          onClick={() => onReviewSettlement(st.id, "CANCELLED")}
                        >
                          <X className="mr-1 h-3.5 w-3.5" />
                          Hủy
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </TabsContent>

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
