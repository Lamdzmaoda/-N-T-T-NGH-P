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
  CardDescription,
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

  return (
    <Card
      role="article"
      size="sm"
      className="min-w-0 rounded-xl border border-border shadow-xs ring-0"
    >
      <CardHeader className="flex items-center gap-3">
        <GoalIcon icon={goal.icon} color={goal.color} />
        <div className="min-w-0 flex-1">
          <CardTitle>
            <h2 className="text-sm font-bold wrap-anywhere">{goal.name}</h2>
          </CardTitle>
          <CardDescription
            className={
              goal.status === "COMPLETED" ? "font-medium text-success" : undefined
            }
          >
            {goalStatus[goal.status]}
          </CardDescription>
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
        <div className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">{progressText}</span>
          <span>
            {goal.targetDate
              ? "Hạn " + shortDate(goal.targetDate)
              : "Không thời hạn"}
          </span>
        </div>
      </CardContent>
      {(!closed || includeInTotal !== undefined) && (
        <CardFooter className="flex-col items-stretch gap-2 border-border">
          {includeInTotal !== undefined && (
            <GoalAssetSwitch goal={goal} initialValue={includeInTotal} />
          )}
          {!closed && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="min-h-10 flex-1 rounded-lg px-2 text-foreground"
                onClick={() => onAction("deposit")}
              >
                <DownloadSimpleIcon
                  data-icon="inline-start"
                  className="text-success"
                />
                Nạp thêm tiền
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="min-h-10 flex-1 rounded-lg px-2 text-foreground"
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
      <div className="grid items-start gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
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
  return (
    <section
      className="grid min-w-0 gap-3 md:gap-4"
      aria-labelledby="savings-heading"
      aria-busy={loading}
    >
      <header className="flex items-center justify-between gap-2">
        <h1 id="savings-heading" className="text-2xl font-bold tracking-tight text-foreground">
          Tiết kiệm
        </h1>
        <Button
          type="button"
          size="lg"
          className="h-10 shrink-0 rounded-lg px-3"
          disabled={!loadedGoals}
          onClick={() => setAction({ type: "create" })}
        >
          <PlusIcon data-icon="inline-start" /> Tạo mục tiêu
        </Button>
      </header>
      <Tabs defaultValue="active" className="min-w-0 gap-3 md:gap-4">
        <TabsList
          aria-label="Trạng thái mục tiêu"
          className="w-full min-w-0 gap-1 rounded-xl border border-border bg-muted p-0.5 group-data-horizontal/tabs:h-12 md:w-fit"
        >
          <TabsTrigger
            value="active"
            className="h-10 rounded-lg px-3 data-active:bg-primary data-active:text-primary-foreground dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground"
          >
            Đang theo dõi
          </TabsTrigger>
          <TabsTrigger
            value="used"
            className="h-10 rounded-lg px-3 data-active:bg-primary data-active:text-primary-foreground dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground"
          >
            Đã sử dụng
          </TabsTrigger>
        </TabsList>
        {!loadedGoals ? (
          <LoadMessage error={loadError} retry={refresh} />
        ) : (
          <>
            <TabsContent value="active">
              {activeGoals?.length ? (
                <GoalCards
                  key={activeGoals.map((goal) => goal.walletId).join(",")}
                  goals={activeGoals}
                  onAction={setAction}
                />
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
                  className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3"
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
