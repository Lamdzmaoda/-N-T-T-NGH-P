import { useEffect, useId, useRef, useState } from "react";
import { DotsThreeIcon, DownloadSimpleIcon, PiggyBankIcon, PlusIcon, TargetIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { getErrorMessage } from "@/lib/errorHandler";
import type { GoalAction } from "@/schemas/savings";
import type { SavingGoal } from "@/services/savingsService";
import { walletService } from "@/services/walletService";
import { useAuthStore } from "@/stores/useAuthStore";
import { useSavingsStore } from "@/stores/useSavingsStore";
import { useWalletStore } from "@/stores/useWalletStore";
import { money, shortDate, useRequest } from "./helpers";
import GoalDialog from "./dialog/GoalDialog";
import { LoadMessage } from "./shared";

const goalStatus = {
  IN_PROGRESS: "Đang tích lũy",
  COMPLETED: "Đã đạt mục tiêu",
  FULFILLED: "Đã sử dụng",
  CANCELLED: "Đã hủy",
};

function GoalAssetSwitch({ goal, initialValue }: { goal: SavingGoal; initialValue: boolean }) {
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
          toast.error(getErrorMessage(error, "Không thể cập nhật cách tính tổng tài sản."));
        }
        void fetchTotalBalance();
      }

      // PATCH đảo trạng thái và không trả về giá trị mới. Đọc lại thay vì gửi PATCH lần nữa khi có lỗi kết nối.
      const wallet = await walletService.getWalletById(goal.walletId);
      setIncluded(wallet.includeInTotal);
    } catch (error) {
      setIncluded(undefined);
      toast.error(getErrorMessage(error, "Không thể tải trạng thái tính vào tổng tài sản."));
    } finally {
      updating.current = false;
      setPending(false);
    }
  }

  return (
    <div className="flex w-full items-center justify-between gap-2">
      {included === undefined ? (
        <>
          <span className="text-xs text-muted-foreground">Chưa tải được trạng thái tính vào tổng</span>
          <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => void update(false)}>Thử lại</Button>
        </>
      ) : (
        <Field orientation="horizontal" data-disabled={pending}>
          <FieldLabel htmlFor={id}>
            Tính vào tổng tài sản<span className="sr-only">{": " + goal.name}</span>
          </FieldLabel>
          <Switch id={id} checked={included} aria-busy={pending}
            disabled={pending} onCheckedChange={() => void update(true)} />
        </Field>
      )}
    </div>
  );
}

function GoalCard({ goal, includeInTotal, onAction }: {
  goal: SavingGoal;
  includeInTotal?: boolean;
  onAction: (type: "edit" | "deposit" | "withdraw" | "remove") => void;
}) {
  const closed = goal.status === "FULFILLED" || goal.status === "CANCELLED";
  const progress = goal.status === "FULFILLED" ? 100 : Math.max(0, Math.min(goal.progressPercentage, 100));

  return (
    <Card role="article" className="min-w-0">
      <CardHeader>
        <div aria-hidden="true" className="mb-2 grid size-10 place-items-center rounded-md bg-muted text-primary">
          <TargetIcon className="size-5" color={goal.color || undefined} />
        </div>
        <CardTitle><h3 className="break-words">{goal.name}</h3></CardTitle>
        <CardDescription>{goalStatus[goal.status]}</CardDescription>
        <CardAction>
          <DropdownMenu>
            <DropdownMenuTrigger aria-label={"Thao tác cho " + goal.name} render={<Button variant="ghost" size="icon" />}>
              <DotsThreeIcon aria-hidden="true" weight="bold" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                {!closed && <DropdownMenuItem onClick={() => onAction("edit")}>Sửa mục tiêu</DropdownMenuItem>}
                {!closed && goal.currentAmount >= goal.targetAmount && <DropdownMenuItem onClick={() => onAction("withdraw")}>Rút tiền</DropdownMenuItem>}
                <DropdownMenuItem variant="destructive" onClick={() => onAction("remove")}>Xóa mục tiêu</DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-2">
        <p className="flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
          <strong className="text-xl font-bold text-foreground">{money(goal.currentAmount)}</strong>
          <span className="text-xs text-muted-foreground">/ {money(goal.targetAmount)}</span>
        </p>
        <div role="progressbar" aria-label={"Tiến độ " + goal.name} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-muted">
          <svg aria-hidden="true" viewBox="0 0 100 3" preserveAspectRatio="none" className="size-full text-primary">
            <rect width={progress} height={3} fill={goal.color || "currentColor"} />
          </svg>
        </div>
        <div className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">{new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(progress)}%</span>
          <span>{goal.targetDate ? "Hạn " + shortDate(goal.targetDate) : "Không thời hạn"}</span>
        </div>
      </CardContent>
      {(!closed || includeInTotal !== undefined) && (
        <CardFooter className="flex-col items-stretch gap-3">
          {includeInTotal !== undefined && <GoalAssetSwitch goal={goal} initialValue={includeInTotal} />}
          {!closed && (
            <Button type="button" variant="outline" size="lg" onClick={() => onAction("deposit")}>
              <DownloadSimpleIcon data-icon="inline-start" /> Nạp thêm tiền
            </Button>
          )}
        </CardFooter>
      )}
    </Card>
  );
}

function GoalCards({ goals, onAction }: { goals: SavingGoal[]; onAction: (action: GoalAction) => void }) {
  const { result, refresh } = useRequest(walletService.getMyWallet, "Không thể tải trạng thái tính vào tổng tài sản.");
  const inclusionByWallet = new Map(result?.data?.map((wallet) => [wallet.id, wallet.includeInTotal]));

  return (
    <>
      {(!result || result.error) && <LoadMessage error={result?.error} retry={refresh} loadingText="Đang tải trạng thái tính vào tổng tài sản…" />}
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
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
  const [action, setAction] = useState<GoalAction>();
  const ownerId = useAuthStore((state) => state.user?.id);
  const loadGoals = useSavingsStore((state) => state.loadGoals);
  const loadedGoals = useSavingsStore((state) => state.ownerId === ownerId ? state.goals : undefined);
  const loadError = useSavingsStore((state) => state.ownerId === ownerId ? state.error : undefined);
  useEffect(() => {
    if (ownerId) void loadGoals(ownerId);
  }, [ownerId, loadGoals]);
  const refresh = () => { if (ownerId) void loadGoals(ownerId); };
  const linkedWalletIds = action && loadedGoals
    ? new Set(loadedGoals.map((goal) => goal.walletId))
    : undefined;
  return (
    <section className="grid gap-4" aria-labelledby="savings-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="savings-heading" className="text-lg font-bold text-foreground">Mục tiêu tiết kiệm</h2>
        <Button type="button" size="lg" onClick={() => setAction({ type: "create" })}>
          <PlusIcon data-icon="inline-start" /> Tạo mục tiêu
        </Button>
      </div>
      {!loadedGoals ? <LoadMessage error={loadError} retry={refresh} /> : loadedGoals.length ? (
        <GoalCards goals={loadedGoals} onAction={setAction} />
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><PiggyBankIcon aria-hidden="true" /></EmptyMedia>
            <EmptyTitle>Chưa có mục tiêu tiết kiệm</EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}
      {action && ownerId && (
        <GoalDialog
          action={action}
          ownerId={ownerId}
          linkedWalletIds={linkedWalletIds}
          goalsError={loadError}
          retryGoals={refresh}
          close={() => setAction(undefined)}
          saved={() => setAction(undefined)}
        />
      )}
    </section>
  );
}
