import { useRef, useState } from "react";
import { ArrowDownToLine, Ellipsis, PiggyBank, Plus, Target } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { getErrorMessage } from "@/lib/errorHandler";
import { savingsService, type SavingGoal } from "@/services/savingsService";
import { walletService } from "@/services/walletService";
import { useWalletStore } from "@/stores/useWalletStore";
import { fieldText, isWholeAmount, money, shortDate, useRequest } from "./helpers";
import { ActionDialog, AmountField, Field, LoadMessage, WalletField } from "./shared";

type GoalAction = { type: "create" } | { type: "edit" | "deposit" | "withdraw" | "remove"; goal: SavingGoal };

const goalStatus = {
  IN_PROGRESS: "Đang tích lũy",
  COMPLETED: "Đã đạt mục tiêu",
  FULFILLED: "Đã sử dụng",
  CANCELLED: "Đã hủy",
};

function GoalAssetSwitch({ goal, initialValue }: { goal: SavingGoal; initialValue: boolean }) {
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
    <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
      {included === undefined ? (
        <>
          <span className="text-xs text-slate-600">Chưa tải được trạng thái tính vào tổng</span>
          <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => void update(false)}>Thử lại</Button>
        </>
      ) : (
        <button
          type="button"
          role="switch"
          aria-checked={included}
          aria-label={"Tính vào tổng tài sản: " + goal.name}
          aria-busy={pending}
          disabled={pending}
          onClick={() => void update(true)}
          className="flex w-full items-center justify-between gap-2 rounded-md text-left text-xs font-medium text-slate-700 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60"
        >
          <span>Tính vào tổng tài sản</span>
          <span aria-hidden="true" className={"relative h-5 w-9 shrink-0 rounded-full transition-colors " + (included ? "bg-blue-600" : "bg-slate-500")}>
            <span className={"absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-xs transition-transform " + (included ? "translate-x-4" : "")} />
          </span>
        </button>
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
  const color = goal.color || "#2563eb";

  return (
    <article className="grid min-w-0 content-start gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-100" style={{ color }}>
          <Target className="size-5" />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label={"Thao tác cho " + goal.name} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100">
            <Ellipsis className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {!closed && <DropdownMenuItem onClick={() => onAction("edit")}>Sửa mục tiêu</DropdownMenuItem>}
            {!closed && goal.currentAmount >= goal.targetAmount && <DropdownMenuItem onClick={() => onAction("withdraw")}>Rút tiền</DropdownMenuItem>}
            <DropdownMenuItem variant="destructive" onClick={() => onAction("remove")}>Xóa mục tiêu</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div>
        <h3 className="break-words text-base font-bold text-slate-900">{goal.name}</h3>
        <p className="mt-1 text-xs text-slate-600">{goalStatus[goal.status]}</p>
      </div>
      <div className="grid gap-2">
        <p className="flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
          <strong className="text-xl font-bold text-slate-900">{money(goal.currentAmount)}</strong>
          <span className="text-xs text-slate-600">/ {money(goal.targetAmount)}</span>
        </p>
        <div role="progressbar" aria-label={"Tiến độ " + goal.name} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full" style={{ width: progress + "%", backgroundColor: color }} />
        </div>
        <div className="flex flex-wrap justify-between gap-1 text-xs text-slate-600">
          <span className="font-semibold text-slate-800">{new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(progress)}%</span>
          <span>{goal.targetDate ? "Hạn " + shortDate(goal.targetDate) : "Không thời hạn"}</span>
        </div>
      </div>
      {includeInTotal !== undefined && <GoalAssetSwitch goal={goal} initialValue={includeInTotal} />}
      {!closed && <Button type="button" variant="outline" className="h-9 w-full rounded-lg" onClick={() => onAction("deposit")}>
        <ArrowDownToLine className="size-4" /> Nạp thêm tiền
      </Button>}
    </article>
  );
}

function GoalDialog({ action, linkedWalletIds, goalsError, retryGoals, close, saved }: {
  action: GoalAction;
  linkedWalletIds?: ReadonlySet<string>;
  goalsError?: string;
  retryGoals: () => void;
  close: () => void;
  saved: () => void;
}) {
  const goal = "goal" in action ? action.goal : undefined;
  const type = action.type;
  const [amountText, setAmount] = useState(type === "edit" ? String(goal?.targetAmount ?? "") : "");
  const [initialText, setInitial] = useState("");
  const isGoalForm = type === "create" || type === "edit";
  const remove = type === "remove";
  const isDeposit = type === "deposit";
  const needsRefund = remove && (goal?.currentAmount ?? 0) > 0;
  const needsWallet = needsRefund || isDeposit || type === "withdraw"
    || (type === "create" && Number(initialText) > 0);
  const title = {
    create: "Tạo mục tiêu",
    edit: "Sửa mục tiêu",
    deposit: "Nạp thêm tiền",
    withdraw: "Rút tiền",
    remove: "Xóa mục tiêu",
  }[type];

  async function submit(form: FormData) {
    const walletId = fieldText(form, "walletId");
    if (walletId && linkedWalletIds?.has(walletId)) throw new Error("Chọn ví ngoài các mục tiêu tiết kiệm.");
    if (remove && goal) {
      if (needsRefund && !walletId) throw new Error("Chọn ví nhận số dư.");
      return savingsService.remove(goal.id, walletId || undefined);
    }
    const amount = Number(amountText);
    if (!isWholeAmount(amountText) || amount < 1000) {
      throw new Error("Nhập số tiền nguyên từ 1.000 ₫.");
    }
    if (isGoalForm) {
      const name = fieldText(form, "name");
      if (!name) throw new Error("Nhập tên mục tiêu.");
      if (type === "edit" && goal) return savingsService.edit(goal.id, { name, targetAmount: amount });
      const initial = Number(initialText);
      if (initialText && !isWholeAmount(initialText)) {
        throw new Error("Nhập số tiền nạp ban đầu hợp lệ.");
      }
      const initialAmount = initial && initial > 0 ? initial : undefined;
      if (initialAmount && !walletId) throw new Error("Chọn ví nguồn để nạp tiền ban đầu.");
      return savingsService.create({
        name, targetAmount: amount, targetDate: fieldText(form, "targetDate") || undefined,
        initialAmount, sourceWalletId: initialAmount ? walletId : undefined,
      });
    }
    if (!goal || !walletId) throw new Error("Chọn ví để tiếp tục.");
    if (!isDeposit && amount > goal.currentAmount) throw new Error("Số tiền rút vượt số dư của mục tiêu.");
    return savingsService.transfer(goal.id, isDeposit ? "deposit" : "withdraw", {
      amount, walletId, note: fieldText(form, "note") || undefined,
    });
  }

  const walletField = needsWallet && (linkedWalletIds ? (
    <WalletField
      label={needsRefund ? "Ví nhận số dư" : type === "withdraw" ? "Ví nhận tiền" : "Ví nguồn"}
      excludedId={goal?.walletId}
      excludedIds={linkedWalletIds}
    />
  ) : (
    <LoadMessage error={goalsError} retry={retryGoals} loadingText="Đang tải thông tin ví liên kết…" />
  ));

  return (
    <ActionDialog title={title} description={goal?.name ?? "Đặt số tiền đích cho kế hoạch của bạn."}
      submit={submit} success="Đã cập nhật mục tiêu tiết kiệm." onClose={close} onSaved={saved}
      action={title} destructive={remove} blocked={needsWallet && !linkedWalletIds}>
      {isGoalForm ? <>
        <Field label="Tên mục tiêu"><Input name="name" required maxLength={100} defaultValue={goal?.name} /></Field>
        <AmountField label="Số tiền mục tiêu (₫)" value={amountText} onChange={setAmount} />
        {type === "create" && <>
          <Field label="Ngày mục tiêu (tùy chọn)"><Input name="targetDate" type="date" /></Field>
          <AmountField label="Nạp ban đầu (tùy chọn)" value={initialText} onChange={setInitial} />
          {walletField}
        </>}
      </> : remove ? <>
        <p className="text-sm text-slate-700">{needsRefund
          ? "Số dư " + money(goal?.currentAmount ?? 0) + " sẽ được chuyển về ví bạn chọn."
          : "Mục tiêu sẽ được xóa khỏi danh sách."}</p>
        {walletField}
      </> : <>
        {walletField}
        <AmountField label="Số tiền (₫)" value={amountText} onChange={setAmount} />
        <Field label="Ghi chú (tùy chọn)"><Input name="note" /></Field>
      </>}
    </ActionDialog>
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
  const { result, refresh } = useRequest(savingsService.list, "Không thể tải mục tiêu tiết kiệm.");
  const linkedWalletIds = action && result?.data
    ? new Set(result.data.map((goal) => goal.walletId))
    : undefined;
  return (
    <section className="grid gap-4" aria-labelledby="savings-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="savings-heading" className="text-lg font-bold text-slate-900">Mục tiêu tiết kiệm</h2>
        <Button type="button" className="h-10 gap-2 rounded-lg bg-blue-600 px-4 text-white hover:bg-blue-700" onClick={() => setAction({ type: "create" })}>
          <Plus className="size-4" /> Tạo mục tiêu
        </Button>
      </div>
      {!result || result.error ? <LoadMessage error={result?.error} retry={refresh} /> : result.data?.length ? (
        <GoalCards goals={result.data} onAction={setAction} />
      ) : (
        <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <PiggyBank className="size-8 text-blue-600" />
          <p className="text-sm font-semibold text-slate-900">Chưa có mục tiêu tiết kiệm</p>
        </div>
      )}
      {action && (
        <GoalDialog
          action={action}
          linkedWalletIds={linkedWalletIds}
          goalsError={result?.error}
          retryGoals={refresh}
          close={() => setAction(undefined)}
          saved={() => { setAction(undefined); refresh(); }}
        />
      )}
    </section>
  );
}
