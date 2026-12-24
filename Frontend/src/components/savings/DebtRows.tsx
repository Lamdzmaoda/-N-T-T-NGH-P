import { useState } from "react";
import { Progress } from "@animate-ui/react/primitives/base-ui/progress";
import { CalendarBlankIcon, ClockIcon, EyeIcon, EyeSlashIcon, CreditCardIcon, HandCoinsIcon, BankIcon, UsersIcon, ReceiptIcon } from "@phosphor-icons/react";
import { type Entry, type DebtGroup, groupLabels, daysUntil } from "./debtHelpers";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { money, shortDate } from "./helpers";

const icons = { FRIENDS: UsersIcon, BANK: BankIcon, CREDIT: CreditCardIcon, OTHER: ReceiptIcon };

export function DebtSummary({ items, receiving, error }: {
  items?: Entry[]; receiving: boolean; error?: string;
}) {
  const [hidden, setHidden] = useState(false);
  const total = (list?: Entry[]) => {
    if (!list) return error ? "Chưa tải được" : "Đang tải…";
    return hidden ? "••••••" : money(list.reduce((sum, item) => sum + item.remainingAmount, 0));
  };
  const overdue = items?.filter(item => item.status === "OVERDUE");
  const soon = items?.filter(item => {
    if (!item.dueDate || item.status !== "ACTIVE") return false;
    const days = daysUntil(item.dueDate);
    return days >= 0 && days <= 7;
  });
  return (
    <section className="ledger-summary" aria-label={receiving ? "Tổng quan khoản cho vay" : "Tổng quan dư nợ"}>
      <div className="col-span-2 min-w-0 md:col-span-1">
        <div className="flex items-center gap-2 font-medium">
          {receiving ? "Tổng còn phải thu" : "Tổng dư nợ"}
          <button type="button" className="rounded-md p-1 hover:bg-white/15"
            aria-label={hidden ? "Hiện số tiền tổng hợp" : "Ẩn số tiền tổng hợp"} onClick={() => setHidden(!hidden)}>
            {hidden ? <EyeSlashIcon size={19}/> : <EyeIcon size={19}/>}
          </button>
        </div>
        <strong className="my-1 block text-2xl tracking-tight lg:text-3xl xl:text-4xl">{total(items)}</strong>
        <span className="text-xs">{items?.length ?? "—"} khoản {receiving ? "còn phải thu" : "cần thanh toán"}</span>
      </div>
      {[
        { label: receiving ? "Hạn thu trong 7 ngày" : "Hạn tất toán trong 7 ngày", list: soon, Icon: CalendarBlankIcon },
        { label: "Quá hạn", list: overdue, Icon: ClockIcon },
      ].map(({ label, list, Icon }) => (
        <div key={label} className="min-w-0 md:border-l md:border-white/30 md:pl-5">
          <div className="flex items-center gap-2 text-xs font-medium sm:text-sm"><Icon className="size-4 shrink-0"/>{label}</div>
          <strong className="mt-2 block text-lg md:text-xl">{list?.length ?? "—"} khoản</strong>
          <span className="text-xs">{total(list)}</span>
        </div>
      ))}
    </section>
  );
}

function Deadline({ item }: { item: Entry }) {
  const days = item.dueDate ? daysUntil(item.dueDate) : Infinity;
  const late = item.status === "OVERDUE";
  const soon = days >= 0 && days <= 7;
  let label = "borrowerName" in item ? "Đang thu" : "Đang trả";
  if (late) label = days < 0 ? `Quá hạn ${-days} ngày` : "Quá hạn";
  else if (soon) label = days === 0 ? "Đến hạn hôm nay" : `Còn ${days} ngày`;
  return (
    <span className="ledger-date">
      <span className={`inline-block rounded-md px-2 py-1 font-medium ${late ? "bg-destructive/10 text-destructive" : soon ? "bg-amber-500/15 text-amber-800 dark:text-amber-300" : "bg-muted text-muted-foreground"}`}>{label}</span>
      <span className="mt-1 block text-muted-foreground">{shortDate(item.dueDate)}</span>
    </span>
  );
}

type ListProps = {
  items: Entry[];
  onOpen: (id: string) => void;
} & ({ receiving: true } | { receiving: false; groups: Record<string, DebtGroup>; changeGroup: (id: string, group: DebtGroup) => void });

export function OpenDebtList(props: ListProps) {
  const receiving = props.receiving;
  return (
    <div className={receiving ? "ledger-list" : "ledger-list with-group"}>
      <div className="ledger-columns text-muted-foreground" aria-hidden="true">
        <span>{receiving ? "Khoản cho vay" : "Khoản nợ"}</span>
        <span>{receiving ? "Đã thu hồi" : "Tiến độ / dư nợ"}</span>
        <span>{receiving ? "Hạn thu" : "Hạn tất toán"}</span>
        <span className="text-right">{receiving ? "Còn phải thu" : "Còn phải trả"}</span>
        {!receiving && <span>Nhóm</span>}
      </div>
      <ul className="divide-y divide-border">
        {props.items.map(item => {
          const credit = "type" in item && item.type === "CREDIT_LINE";
          const group = props.receiving ? undefined : props.groups[item.id] ?? (credit ? "CREDIT" : "OTHER");
          const Icon = group ? icons[group] : HandCoinsIcon;
          const amount = credit ? item.remainingAmount : Math.max(0, item.principalAmount - item.remainingAmount);
          const progress = item.principalAmount > 0 ? Math.max(0, Math.min(100, amount / item.principalAmount * 100)) : 0;
          const percent = progress.toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "%";
          const label = credit ? "Dư nợ" : receiving ? "Đã thu" : "Đã trả";
          return (
            <li key={item.id} className="ledger-entry transition-colors hover:bg-muted/35">
              <button type="button" className="ledger-open text-left focus-visible:outline-2 focus-visible:outline-ring"
                onClick={() => props.onOpen(item.id)} aria-label={`Xem chi tiết ${receiving ? "khoản cho vay" : "khoản nợ"} ${item.name}`}>
                <span className="flex min-w-0 items-center gap-2.5">
                  <span data-group={group} className="ledger-icon"><Icon size={20} /></span>
                  <span className="min-w-0">
                    <strong className="block text-sm">{item.name}</strong>
                    <span className="mt-1 block text-muted-foreground">{"borrowerName" in item ? item.borrowerName : item.lenderName}</span>
                  </span>
                </span>
                <span className="ledger-progress">
                  <span className="mb-2 flex flex-wrap justify-between gap-1">
                    <span className="text-muted-foreground">{label} {money(amount)}</span>
                    <b>{percent}</b>
                  </span>
                  <Progress.Root value={progress} aria-label={label + " " + item.name} aria-valuetext={percent} render={<span />} className="block">
                    <Progress.Track render={<span />} className="block h-1.5 overflow-hidden rounded-full bg-muted">
                      <Progress.Indicator render={<span />} className={`block h-full rounded-full ${receiving ? "bg-success" : "bg-primary"}`} />
                    </Progress.Track>
                  </Progress.Root>
                </span>
                <Deadline item={item} />
                <span className="ledger-amount text-right">
                  <strong className="block text-sm">{money(item.remainingAmount)}</strong>
                  <span className="mt-1 block text-muted-foreground">{credit ? "Hạn mức" : receiving ? "Cho vay" : "Gốc"} {money(item.principalAmount)}</span>
                  {"monthlyPayment" in item && item.monthlyPayment != null && item.remainingAmount > 0 &&
                    <span className="block font-medium">{money(item.monthlyPayment)}/tháng</span>}
                </span>
              </button>
              {!props.receiving && <NativeSelect className="debt-group-select" aria-label={"Nhóm khoản nợ " + item.name}
                value={group} onChange={event => props.changeGroup(item.id, event.target.value as DebtGroup)}>
                {Object.entries(groupLabels).map(([value, name]) => <NativeSelectOption key={value} value={value}>{name}</NativeSelectOption>)}
              </NativeSelect>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
