import { useCallback, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { debtService, type Debt, type DebtInput } from "@/services/debtService";
import { savingsService } from "@/services/savingsService";
import { fieldText, isWholeAmount, money, selectClass, shortDate, useRequest } from "./helpers";
import { ActionDialog, AmountField, Field, LoadMessage, WalletField } from "./shared";

const statusLabel = { ACTIVE: "Đang trả", PAID: "Đã tất toán", OVERDUE: "Quá hạn" };
const statusClass = {
  ACTIVE: "bg-amber-50 text-amber-800",
  PAID: "bg-emerald-50 text-emerald-800",
  OVERDUE: "bg-rose-50 text-rose-800",
};

function NewDebtDialog({ close, saved }: { close: () => void; saved: () => void }) {
  const [type, setType] = useState<DebtInput["type"]>("TERM_LOAN");
  const [principal, setPrincipal] = useState("");
  const [initial, setInitial] = useState("");
  const credit = type === "CREDIT_LINE";

  async function submit(form: FormData) {
    const name = fieldText(form, "name");
    const lenderName = fieldText(form, "lenderName");
    const interestRate = Number(fieldText(form, "interestRate"));
    if (!name || !lenderName) throw new Error("Nhập tên khoản nợ và bên cho vay.");
    const principalAmount = Number(principal);
    if (!isWholeAmount(principal) || principalAmount <= 0) {
      throw new Error("Nhập số tiền nguyên lớn hơn 0 ₫.");
    }
    const initialRemainingAmount = initial ? Number(initial) : undefined;
    if (initialRemainingAmount !== undefined &&
      (!isWholeAmount(initial) || initialRemainingAmount > principalAmount)) {
      throw new Error("Dư nợ ban đầu phải từ 0 đến số tiền gốc hoặc hạn mức.");
    }
    await debtService.create({
      name, lenderName, type, principalAmount, interestRate, initialRemainingAmount,
      dueDate: fieldText(form, "dueDate") || undefined,
      note: fieldText(form, "note") || undefined,
      disburseToWallet: credit ? undefined : form.has("disburse"),
    });
  }

  return (
    <ActionDialog title="Thêm khoản nợ" description="Ghi lại khoản bạn đi vay hoặc hạn mức tín dụng đang dùng."
      submit={submit} success="Đã thêm khoản nợ." onClose={close} onSaved={saved} action="Thêm khoản nợ">
      <Field label="Loại khoản nợ">
        <select className={selectClass} value={type} onChange={(event) => setType(event.target.value === "CREDIT_LINE" ? "CREDIT_LINE" : "TERM_LOAN")}>
          <option value="TERM_LOAN">Khoản vay cố định</option>
          <option value="CREDIT_LINE">Hạn mức tín dụng</option>
        </select>
      </Field>
      <Field label="Tên khoản nợ"><Input name="name" maxLength={120} required /></Field>
      <Field label="Bên cho vay"><Input name="lenderName" maxLength={100} required /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <AmountField label={credit ? "Hạn mức (₫)" : "Tiền gốc (₫)"} value={principal} onChange={setPrincipal} />
        <AmountField label="Dư nợ ban đầu (tùy chọn)" value={initial} onChange={setInitial} />
        <Field label="Lãi suất (%/năm)"><Input name="interestRate" type="number" min="0" max="500" step="any" defaultValue="0" required /></Field>
        <Field label="Hạn trả (tùy chọn)"><Input name="dueDate" type="date" /></Field>
      </div>
      {!credit && <label className="flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" name="disburse" className="mt-1" /> Đưa tiền vay vào ví để chi tiêu
      </label>}
      <Field label="Ghi chú (tùy chọn)"><Input name="note" /></Field>
    </ActionDialog>
  );
}

function RepaymentDialog({ debt, close, saved }: { debt: Debt; close: () => void; saved: () => void }) {
  const [principal, setPrincipal] = useState("");
  const [interest, setInterest] = useState("");
  const { result: goalsResult, refresh: refreshGoals } = useRequest(
    savingsService.list,
    "Không thể tải thông tin ví liên kết với mục tiêu tiết kiệm.",
  );
  const linkedWalletIds = goalsResult?.data
    ? new Set(goalsResult.data.map((goal) => goal.walletId))
    : undefined;

  async function submit(form: FormData) {
    const principalPaid = Number(principal);
    const interestPaid = Number(interest);
    const paymentWalletId = fieldText(form, "walletId");
    if (![principal, interest].every((amount) => !amount || isWholeAmount(amount)) ||
      principalPaid + interestPaid <= 0) {
      throw new Error("Nhập ít nhất một số tiền trả gốc hoặc lãi hợp lệ.");
    }
    if (principalPaid > debt.remainingAmount) throw new Error("Tiền trả gốc vượt dư nợ.");
    if (!paymentWalletId) throw new Error("Chọn ví thanh toán.");
    if (paymentWalletId === debt.walletId || linkedWalletIds?.has(paymentWalletId)) {
      throw new Error("Chọn một ví thanh toán khác.");
    }
    await debtService.repay(debt.id, {
      principalPaid, interestPaid, paymentWalletId, note: fieldText(form, "note") || undefined,
    });
  }

  return (
    <ActionDialog title="Ghi nhận trả nợ" description={"Dư nợ của " + debt.name + " là " + money(debt.remainingAmount) + "."}
      submit={submit} success="Đã ghi nhận trả nợ." onClose={close} onSaved={saved}
      action="Ghi nhận" blocked={!linkedWalletIds}>
      {linkedWalletIds ? (
        <WalletField label="Ví thanh toán" excludedId={debt.walletId} excludedIds={linkedWalletIds} />
      ) : (
        <LoadMessage error={goalsResult?.error} retry={refreshGoals} loadingText="Đang tải thông tin ví liên kết…" />
      )}
      <AmountField label="Tiền trả gốc (₫)" value={principal} onChange={setPrincipal} />
      <AmountField label="Tiền trả lãi (₫)" value={interest} onChange={setInterest} />
      <Field label="Ghi chú (tùy chọn)"><Input name="note" /></Field>
    </ActionDialog>
  );
}

function DebtDetailDialog({ id, close, refreshList }: { id: string; close: () => void; refreshList: () => void }) {
  const [repaying, setRepaying] = useState(false);
  const load = useCallback((signal: AbortSignal) => debtService.detail(id, signal), [id]);
  const { result, refresh } = useRequest(load, "Không thể tải chi tiết khoản nợ.");
  const detail = result?.data;
  if (repaying && detail) {
    return <RepaymentDialog debt={detail.debtLoan} close={() => setRepaying(false)} saved={() => {
      setRepaying(false);
      refresh();
      refreshList();
    }} />;
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl p-5 sm:max-w-lg sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">{detail?.debtLoan.name ?? "Chi tiết khoản nợ"}</DialogTitle>
          <DialogDescription className="text-sm">{detail?.debtLoan.lenderName ?? "Thông tin khoản vay và lịch sử trả nợ."}</DialogDescription>
        </DialogHeader>
        {detail ? <>
          <dl className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
            <div><dt className="text-slate-600">Còn phải trả</dt><dd className="text-base font-bold tabular-nums">{money(detail.debtLoan.remainingAmount)}</dd></div>
            <div><dt className="text-slate-600">Hạn trả</dt><dd className="text-base font-semibold">{shortDate(detail.debtLoan.dueDate)}</dd></div>
          </dl>
          {detail.debtLoan.note && <p className="break-words text-sm text-slate-700">{detail.debtLoan.note}</p>}
          <div className="grid gap-2">
            <h3 className="text-sm font-bold text-slate-900">Lịch sử trả nợ</h3>
            {(detail.repayments ?? []).length > 0 ? (
              <ul className="max-h-56 divide-y divide-slate-100 overflow-auto">
                {detail.repayments.map((record) => (
                  <li key={record.id} className="grid gap-1 py-2">
                    <div className="flex flex-wrap justify-between gap-1 text-sm">
                      <span>{shortDate(record.repaymentDate)}</span>
                      <strong className="tabular-nums">{money(record.totalPaid)}</strong>
                    </div>
                    <span className="text-xs text-slate-600">Gốc {money(record.principalPaid)} · Lãi {money(record.interestPaid)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-slate-600">Chưa có lần trả nợ nào.</p>}
          </div>
          {detail.debtLoan.remainingAmount > 0 && <DialogFooter>
            <Button type="button" onClick={() => setRepaying(true)}>Ghi nhận trả nợ</Button>
          </DialogFooter>}
        </> : <LoadMessage error={result?.error} retry={refresh} />}
      </DialogContent>
    </Dialog>
  );
}

export default function DebtLedger() {
  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const { result, refresh } = useRequest(debtService.list, "Không thể tải sổ nợ.");
  const debts = result?.data;
  const remaining = debts?.reduce((sum, debt) => sum + debt.remainingAmount, 0);

  return (
    <section className="grid gap-4" aria-labelledby="debt-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="debt-heading" className="text-lg font-bold text-slate-900">Sổ nợ</h2>
        <Button type="button" className="h-10 gap-2 rounded-lg bg-blue-600 px-4 text-white hover:bg-blue-700" onClick={() => setAdding(true)}>
          <Plus className="size-4" /> Thêm khoản nợ
        </Button>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-700"><ArrowDownLeft className="size-5" /></div>
            <div>
              <h3 className="text-sm font-semibold text-slate-700">Bạn cần trả</h3>
              {remaining !== undefined && <p className="text-xl font-bold tracking-tight text-slate-900 tabular-nums">{money(remaining)}</p>}
            </div>
          </div>
          <div className="mt-4 border-t border-slate-100 pt-2">
            {!debts ? <LoadMessage error={result?.error} retry={refresh} /> : debts.length ? (
              <ul className="divide-y divide-slate-100">
                {debts.map((debt) => (
                  <li key={debt.id}>
                    <button type="button" className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 rounded-lg px-1.5 py-3 text-left hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600" onClick={() => setSelectedId(debt.id)}>
                      <span className="min-w-0">
                        <strong className="block break-words text-sm text-slate-900">{debt.name}</strong>
                        <span className="block text-xs text-slate-600">{debt.dueDate ? "Hạn " + shortDate(debt.dueDate) : "Không thời hạn"}</span>
                      </span>
                      <span className="grid justify-items-end gap-1 text-right">
                        <strong className="text-sm text-slate-900 tabular-nums">{money(debt.remainingAmount)}</strong>
                        <span className={"rounded-full px-2 py-0.5 text-[11px] font-medium " + statusClass[debt.status]}>{statusLabel[debt.status]}</span>
                      </span>
                      <ChevronRight aria-hidden="true" className="size-4 text-slate-400" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="py-3 text-sm text-slate-600">Chưa có khoản cần trả.</p>}
          </div>
        </article>
        <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><ArrowUpRight className="size-5" /></div>
            <h3 className="text-sm font-semibold text-slate-700">Người khác cần trả</h3>
          </div>
          <p className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-600">MoniQ chưa hỗ trợ theo dõi khoản cho vay.</p>
        </article>
      </div>
      {adding && <NewDebtDialog close={() => setAdding(false)} saved={() => { setAdding(false); refresh(); }} />}
      {selectedId && <DebtDetailDialog key={selectedId} id={selectedId} close={() => setSelectedId(undefined)} refreshList={refresh} />}
    </section>
  );
}
