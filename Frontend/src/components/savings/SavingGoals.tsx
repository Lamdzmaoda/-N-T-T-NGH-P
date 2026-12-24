import { useEffect, useId, useRef, useState } from "react";
import {
  DotsThreeIcon,
  DownloadSimpleIcon,
  PiggyBankIcon,
  PlusIcon,
  UploadSimpleIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { getErrorMessage } from "@/lib/errorHandler";
import type { GoalAction } from "@/schemas/savings";
import type { SavingGoal } from "@/types/saving";
import { walletService } from "@/services/walletService";
import { useAuthStore } from "@/stores/useAuthStore";
import { useSavingStore } from "@/stores/useSavingsStore";
import { useWalletStore } from "@/stores/useWalletStore";
import { money, shortDate, useRequest } from "./helpers";
import GoalDialog from "./dialog/GoalDialog";
import FulfillGoalDialog from "./dialog/FulfillGoalDialog";
import { LoadMessage } from "./shared";
import { GoalIcon } from "./GoalAppearance";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const goalStatus = {
  IN_PROGRESS: "Đang tích lũy",
  COMPLETED: "Đã đạt mục tiêu",
  FULFILLED: "Đã sử dụng",
  CANCELLED: "Đã hủy",
};

function GoalAssetSwitch({
  goal,
  initialValue,
}: {
  goal: SavingGoal;
  initialValue: boolean;
}) {
  const id = useId();
  const [included, setIncluded] = useState<boolean | undefined>(initialValue);
  const [pending, setPending] = useState(false);
  const updating = useRef(false);
  const fetchTotalBalance = useWalletStore((state) => state.fetchTotalBalance);

  async function update(toggle: boolean) {
    if (updating.current) return;
    updating.current = true;
    setPending(true);

    try {
      if (toggle) {
        try {
          await walletService.transferState(goal.walletId);
        } catch (error) {
          toast.error(
            getErrorMessage(
              error,
              "Không thể cập nhật cách tính tổng tài sản.",
            ),
          );
        }
        void fetchTotalBalance();
      }

      // PATCH đảo trạng thái và không trả về giá trị mới. Đọc lại thay vì gửi PATCH lần nữa khi có lỗi kết nối.
      const wallet = await walletService.getWalletById(goal.walletId);
      setIncluded(wallet.includeInTotal);
    } catch (error) {
      setIncluded(undefined);
      toast.error(
        getErrorMessage(
          error,
          "Không thể tải trạng thái tính vào tổng tài sản.",
        ),
      );
    } finally {
      updating.current = false;
      setPending(false);
    }
  }

  return (
    <div className="flex w-full items-center justify-between gap-2">
      {included === undefined ? (
        <>
          <span className="text-xs text-muted-foreground">
            Chưa tải được trạng thái tính vào tổng
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => void update(false)}
          >
            Thử lại
          </Button>
        </>
      ) : (
        <Field orientation="horizontal" data-disabled={pending}>
          <FieldLabel htmlFor={id}>
            Tính vào tổng tài sản
            <span className="sr-only">{": " + goal.name}</span>
          </FieldLabel>
          <Switch
            id={id}
            checked={included}
            aria-busy={pending}
            disabled={pending}
            onCheckedChange={() => void update(true)}
          />
        </Field>
      )}
    </div>
  );
}

function GoalCard({
  goal,
  includeInTotal,
  onAction,
}: {
  goal: SavingGoal;
  includeInTotal?: boolean;
  onAction: (type: Exclude<GoalAction["type"], "create"> | "fulfill") => void;
}) {
  const closed = goal.status === "FULFILLED" || goal.status === "CANCELLED";
  const completed = goal.status === "COMPLETED";
  const todayStr = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();
  const isOverdue = !completed && !closed && Boolean(goal.targetDate && goal.targetDate.slice(0, 10) < todayStr);
  const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
  const percentage =
    goal.status === "FULFILLED"
      ? 100
      : goal.targetAmount > 0
        ? Math.max(0, (goal.currentAmount / goal.targetAmount) * 100)
        : 0;
  const progress = Math.min(percentage, 100);
  const progressText =
    new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(
      percentage,
    ) + "%";
  const statusLabel = isOverdue ? "Đã quá hạn" : goalStatus[goal.status];
  const statusBadgeClass = completed
    ? "bg-success/15 text-success"
    : isOverdue
      ? "bg-destructive/15 text-destructive"
      : "bg-primary/15 text-primary";
  const statusTextClass = completed
    ? "text-success"
    : isOverdue
      ? "text-destructive"
      : "text-foreground";

  return (
    <Card
      role="article"
      size="sm"
      className="flex min-w-0 flex-col justify-between rounded-2xl border border-border bg-card shadow-xs ring-0 transition-colors hover:border-primary/40"
    >
      <CardHeader className="flex items-start gap-3">
        <GoalIcon icon={goal.icon} color={goal.color} />
        <div className="min-w-0 flex-1">
          <CardTitle>
            <h2 className="truncate text-sm font-bold text-foreground">{goal.name}</h2>
          </CardTitle>
          <span className={`mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${statusBadgeClass}`}>
            {statusLabel}
          </span>
        </div>
        <CardAction>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              aria-label={"Thao tác cho " + goal.name}
              render={<Button variant="ghost" size="icon" className="size-10 rounded-lg" />}
            >
              <DotsThreeIcon aria-hidden="true" weight="bold" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                {!closed && (
                  <DropdownMenuItem onClick={() => onAction("edit")}>
                    Sửa mục tiêu
                  </DropdownMenuItem>
                )}
                {goal.status === "COMPLETED" && goal.currentAmount > 0 && (
                  <DropdownMenuItem onClick={() => onAction("fulfill")}>
                    Dùng tiền cho mục tiêu
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => onAction("remove")}
                >
                  Xóa mục tiêu
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-2">
        <dl aria-label={"Số tiền của " + goal.name} className="grid grid-cols-2 gap-2 rounded-lg bg-muted/60 px-2.5 py-2">
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Đã tích lũy</dt>
            <dd className="mt-0.5 text-sm font-bold wrap-anywhere text-foreground tabular-nums">
              {money(goal.currentAmount)}
            </dd>
          </div>
          <div className="min-w-0 text-right">
            <dt className="text-xs text-muted-foreground">Mục tiêu</dt>
            <dd className="mt-0.5 text-sm font-semibold wrap-anywhere text-foreground tabular-nums">
              {money(goal.targetAmount)}
            </dd>
          </div>
        </dl>
        <div
          role="progressbar"
          aria-label={"Tiến độ " + goal.name}
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuetext={progressText}
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 100 3"
            preserveAspectRatio="none"
            className="size-full text-primary"
          >
            <rect width={progress} height={3} fill={goal.color || "#10B981"} />
          </svg>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-1 text-xs tabular-nums text-muted-foreground">
          <span className={`font-semibold ${statusTextClass}`}>
            {completed || remaining === 0 ? progressText : `${progressText} · Thiếu ${money(remaining)}`}
          </span>
          <span>
            {goal.targetDate
              ? "Hạn " + shortDate(goal.targetDate)
              : "Không thời hạn"}
          </span>
        </div>
      </CardContent>
      {(!closed || includeInTotal !== undefined) && (
        <CardFooter className="flex-col items-stretch gap-2.5 border-border">
          {includeInTotal !== undefined && (
            <GoalAssetSwitch goal={goal} initialValue={includeInTotal} />
          )}
          {!closed && (
            <div className="grid grid-cols-2 gap-2">
              {completed && goal.currentAmount > 0 ? (
                <Button
                  type="button"
                  size="lg"
                  className="min-h-10 rounded-lg px-2 font-semibold"
                  onClick={() => onAction("fulfill")}
                >
                  Sử dụng
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="min-h-10 rounded-lg px-2 text-foreground"
                  onClick={() => onAction("deposit")}
                >
                  <DownloadSimpleIcon
                    data-icon="inline-start"
                    className="text-success"
                  />
                  Nạp thêm
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="min-h-10 rounded-lg px-2 text-foreground"
                onClick={() => onAction("withdraw")}
              >
                <UploadSimpleIcon
                  data-icon="inline-start"
                  className="text-primary"
                />
                Rút tiền
              </Button>
            </div>
          )}
        </CardFooter>
      )}
    </Card>
  );
}

type PageAction =
  | GoalAction
  | { type: "fulfill"; goal: SavingGoal }
  | { type: "detail"; goal: SavingGoal };

function UsedGoalCard({
  goal,
  onAction,
}: {
  goal: SavingGoal;
  onAction: (action: PageAction) => void;
}) {
  return (
    <article className="min-w-0 rounded-xl border border-border bg-card">
      <header className="flex items-start gap-2.5 p-3">
        <GoalIcon icon={goal.icon} color={goal.color} />
        <div className="min-w-0 flex-1 self-center">
          <h2 className="text-sm font-bold wrap-anywhere text-foreground">{goal.name}</h2>
          <p className="mt-0.5 text-xs font-medium text-success">Đã sử dụng</p>
        </div>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger
            aria-label={"Thao tác cho " + goal.name}
            render={<Button variant="ghost" size="icon" className="size-10 rounded-lg" />}
          >
            <DotsThreeIcon aria-hidden="true" weight="bold" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onAction({ type: "remove", goal })}
            >
              Xóa mục tiêu
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      <div className="flex items-center justify-between gap-2 border-t border-border p-3">
        <dl className="min-w-0">
          <dt className="text-xs text-muted-foreground">Số tiền mục tiêu</dt>
          <dd className="mt-0.5 text-sm font-semibold wrap-anywhere text-foreground tabular-nums">
            {money(goal.targetAmount)}
          </dd>
        </dl>
        <Button
          type="button"
          variant="outline"
          className="h-10 shrink-0 rounded-lg px-2.5"
          onClick={() => onAction({ type: "detail", goal })}
        >
          Xem chi tiết
        </Button>
      </div>
    </article>
  );
}

function GoalCards({
  goals,
  onAction,
}: {
  goals: SavingGoal[];
  onAction: (action: PageAction) => void;
}) {
  const { result, refresh } = useRequest(
    walletService.getMyWallet,
    "Không thể tải trạng thái tính vào tổng tài sản.",
  );
  const inclusionByWallet = new Map(
    result?.data?.map((wallet) => [wallet.id, wallet.includeInTotal]),
  );

  return (
    <>
      {(!result || result.error) && (
        <LoadMessage
          error={result?.error}
          retry={refresh}
          loadingText="Đang tải trạng thái tính vào tổng tài sản…"
        />
      )}
      <div className="dash-enter grid items-start gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
        {goals.map((goal) => (
          <GoalCard
            key={goal.id}
            goal={goal}
            includeInTotal={inclusionByWallet.get(goal.walletId)}
            onAction={(type) => onAction({ type, goal })}
          />
        ))}
      </div>
    </>
  );
}

export default function SavingGoals() {
  const ownerId = useAuthStore((state) => state.user?.id);
  return <AccountSavingGoals key={ownerId} ownerId={ownerId} />;
}

function AccountSavingGoals({ ownerId }: { ownerId?: string }) {
  const [action, setAction] = useState<PageAction>();
  const [reload, setReload] = useState(0);
  const fetchAllGoals = useSavingStore((state) => state.fetchAllGoals);
  const loading = useSavingStore(
    (state) => state.ownerId === ownerId && state.loading,
  );
  const loadedGoals = useSavingStore((state) =>
    ownerId && state.ownerId === ownerId && !state.loading && !state.error
      ? state.savings
      : undefined,
  );
  const loadError = useSavingStore((state) =>
    state.ownerId === ownerId ? state.error : undefined,
  );
  useEffect(() => {
    if (!ownerId) return;
    const controller = new AbortController();
    void fetchAllGoals(controller.signal);
    return () => controller.abort();
  }, [ownerId, fetchAllGoals, reload]);
  const refresh = () => setReload((value) => value + 1);
  const linkedWalletIds =
    action && loadedGoals
      ? new Set(loadedGoals.map((goal) => goal.walletId))
      : undefined;
  const activeGoals = loadedGoals?.filter(
    (goal) => goal.status !== "FULFILLED",
  );
  const usedGoals = loadedGoals?.filter((goal) => goal.status === "FULFILLED");
  const totalSaved = activeGoals?.reduce((sum, g) => sum + g.currentAmount, 0) ?? 0;
  const totalTarget = activeGoals?.reduce((sum, g) => sum + g.targetAmount, 0) ?? 0;
  const totalRemaining = Math.max(0, totalTarget - totalSaved);
  const totalPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 1000) / 10) : 0;
  const completedCount = activeGoals?.filter((g) => g.status === "COMPLETED").length ?? 0;
  const todayIso = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();
  const overdueCount =
    activeGoals?.filter(
      (g) => g.status !== "COMPLETED" && g.targetDate && g.targetDate.slice(0, 10) < todayIso,
    ).length ?? 0;

  return (
    <section
      className="grid min-w-0 gap-4 md:gap-5"
      aria-labelledby="savings-heading"
      aria-busy={loading}
    >
      <Tabs defaultValue="active" className="min-w-0 gap-4 md:gap-5">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 id="savings-heading" className="text-2xl font-bold tracking-tight text-foreground">
              Tiết kiệm
            </h1>
            <p className="mt-0.5 hidden text-xs text-muted-foreground sm:block">
              Theo dõi tiến độ các mục tiêu tài chính và phân bổ tích lũy.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <TabsList
              aria-label="Trạng thái mục tiêu"
              className="gap-1 rounded-xl border border-border bg-card p-1 group-data-horizontal/tabs:h-10"
            >
              <TabsTrigger
                value="active"
                className="h-8 rounded-lg px-3 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground"
              >
                Đang theo dõi{activeGoals ? ` (${activeGoals.length})` : ""}
              </TabsTrigger>
              <TabsTrigger
                value="used"
                className="h-8 rounded-lg px-3 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground"
              >
                Đã sử dụng{usedGoals ? ` (${usedGoals.length})` : ""}
              </TabsTrigger>
            </TabsList>
            <Button
              type="button"
              size="lg"
              className="h-10 shrink-0 rounded-lg px-3.5 font-semibold"
              disabled={!loadedGoals}
              onClick={() => setAction({ type: "create" })}
            >
              <PlusIcon data-icon="inline-start" /> Tạo mục tiêu
            </Button>
          </div>
        </header>
        {!loadedGoals ? (
          <LoadMessage error={loadError} retry={refresh} />
        ) : (
          <>
            <TabsContent value="active" className="dash-enter space-y-4">
              {activeGoals && activeGoals.length > 0 && (
                <section
                  aria-label="Tổng quan mục tiêu tiết kiệm"
                  className="rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5"
                >
                  <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-0">
                    <div className="min-w-0 sm:pr-5">
                      <dt className="text-xs font-medium text-muted-foreground">Tổng đã tích lũy</dt>
                      <dd className="mt-1 break-words text-xl font-bold tabular-nums text-success sm:text-2xl">
                        {money(totalSaved)}
                      </dd>
                    </div>
                    <div className="min-w-0 sm:border-l sm:border-border sm:px-5">
                      <dt className="text-xs font-medium text-muted-foreground">Tổng mục tiêu</dt>
                      <dd className="mt-1 break-words text-xl font-bold tabular-nums text-foreground sm:text-2xl">
                        {money(totalTarget)}
                      </dd>
                    </div>
                    <div className="min-w-0 sm:border-l sm:border-border sm:pl-5">
                      <dt className="text-xs font-medium text-muted-foreground">Còn cần tích lũy</dt>
                      <dd className="mt-1 flex flex-wrap items-baseline gap-2">
                        <span className="break-words text-xl font-bold tabular-nums text-foreground sm:text-2xl">
                          {money(totalRemaining)}
                        </span>
                        <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs font-semibold tabular-nums text-success">
                          {totalPct}%
                        </span>
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-4 space-y-2">
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-success transition-all duration-300"
                        style={{ width: `${totalPct}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>
                        {completedCount}/{activeGoals.length} mục tiêu đã đạt
                        {overdueCount > 0 ? ` · ${overdueCount} đã quá hạn` : ""}
                      </span>
                      <span className="font-medium tabular-nums">{totalPct}% tổng kế hoạch</span>
                    </div>
                  </div>
                </section>
              )}
              {activeGoals?.length ? (
                <div className="space-y-4">
                  <GoalCards
                    key={activeGoals.map((goal) => goal.walletId).join(",")}
                    goals={activeGoals}
                    onAction={setAction}
                  />
                </div>
              ) : (
                <Empty className="rounded-xl border border-border bg-card">
                  <EmptyHeader>
                    <EmptyMedia
                      variant="icon"
                      className="rounded-xl bg-success/10 text-success"
                    >
                      <PiggyBankIcon aria-hidden="true" />
                    </EmptyMedia>
                    <EmptyTitle>Chưa có mục tiêu đang theo dõi</EmptyTitle>
                  </EmptyHeader>
                </Empty>
              )}
            </TabsContent>
            <TabsContent value="used">
              {usedGoals?.length ? (
                <section
                  className="dash-enter grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3"
                  aria-label="Mục tiêu đã sử dụng"
                >
                  {usedGoals.map((goal) => (
                    <UsedGoalCard
                      key={goal.id}
                      goal={goal}
                      onAction={setAction}
                    />
                  ))}
                </section>
              ) : (
                <Empty className="rounded-xl border border-border bg-card">
                  <EmptyHeader>
                    <EmptyTitle>Chưa có mục tiêu đã sử dụng</EmptyTitle>
                  </EmptyHeader>
                </Empty>
              )}
            </TabsContent>
          </>
        )}
      </Tabs>
      {action?.type === "detail" && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setAction(undefined);
          }}
        >
          <DialogContent className="savings-theme rounded-xl bg-card">
            <DialogHeader>
              <DialogTitle className="pr-8 wrap-anywhere">{action.goal.name}</DialogTitle>
              <DialogDescription>
                Thông tin mục tiêu đã sử dụng
              </DialogDescription>
            </DialogHeader>
            <dl className="grid gap-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Trạng thái</dt>
                <dd>Đã sử dụng</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Số tiền mục tiêu</dt>
                <dd className="font-semibold tabular-nums">
                  {money(action.goal.targetAmount)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Ngày mục tiêu</dt>
                <dd>
                  {action.goal.targetDate
                    ? shortDate(action.goal.targetDate)
                    : "Không thời hạn"}
                </dd>
              </div>
            </dl>
          </DialogContent>
        </Dialog>
      )}
      {action?.type === "fulfill" && ownerId && (
        <FulfillGoalDialog
          goal={action.goal}
          close={() => setAction(undefined)}
        />
      )}
      {action &&
        action.type !== "fulfill" &&
        action.type !== "detail" &&
        ownerId && (
          <GoalDialog
            action={action}
            linkedWalletIds={linkedWalletIds}
            goalsError={loadError}
            retryGoals={refresh}
            close={() => setAction(undefined)}
          />
        )}
    </section>
  );
}
