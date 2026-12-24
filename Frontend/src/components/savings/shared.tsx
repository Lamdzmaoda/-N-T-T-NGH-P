import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Controller, type Control, type FieldPath, type FieldValues, type UseFormRegisterReturn } from "react-hook-form";
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MoneyInput } from "@/components/ui/money-input";
import { Field as UiField, FieldError, FieldGroup, FieldLabel, FieldSet } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage } from "@/lib/errorHandler";
import { useWalletStore } from "@/stores/useWalletStore";
import { money, useRequest } from "./helpers";

export function LoadMessage({ error, retry, loadingText = "Đang tải dữ liệu…" }: {
  error?: string; retry: () => void; loadingText?: string;
}) {
  return error ? (
    <Alert variant="destructive" className="min-h-10">
      <AlertDescription>{error}</AlertDescription>
      <AlertAction>
        <Button type="button" variant="outline" size="xs" onClick={retry}>Thử lại</Button>
      </AlertAction>
    </Alert>
  ) : (
    <div role="status">
      <span className="sr-only">{loadingText}</span>
      <Skeleton aria-hidden="true" className="h-8 w-full" />
    </div>
  );
}

type FieldControlProps = { id: string; "aria-invalid": boolean; "aria-describedby"?: string };

export function Field({ label, error, children }: {
  label: string;
  error?: string;
  children: (props: FieldControlProps) => ReactNode;
}) {
  const id = useId();
  const errorId = id + "-error";
  return (
    <UiField data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": error ? errorId : undefined })}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </UiField>
  );
}

export function AmountField<T extends FieldValues>({ label, name, control }: {
  label: string; name: FieldPath<T>; control: Control<T>;
}) {
  return (
    <Controller control={control} name={name} render={({ field, fieldState }) => (
      <Field label={label} error={fieldState.error?.message}>
        {(props) => (
          <MoneyInput {...props} name={field.name} ref={field.ref} onBlur={field.onBlur}
            value={typeof field.value === "string" ? field.value : ""} onValueChange={field.onChange} />
        )}
      </Field>
    )} />
  );
}

export function ActionDialog({ title, description, children, onSubmit, onClose,
  pending, action = "Lưu", destructive = false, blocked = false }: {
  title: string;
  description: string;
  children: ReactNode;
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onClose: () => void;
  pending: boolean;
  action?: string;
  destructive?: boolean;
  blocked?: boolean;
}) {
  const [error, setError] = useState("");
  const submitting = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (blocked || submitting.current) return;
    submitting.current = true;
    setError("");
    try {
      await onSubmit(event);
    } catch (error) {
      setError(getErrorMessage(error, "Không thể lưu thay đổi."));
    } finally {
      submitting.current = false;
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !submitting.current) onClose(); }}>
      <DialogContent className="savings-theme max-h-11/12 overflow-y-auto rounded-xl bg-card sm:max-w-lg" showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" noValidate onSubmit={handleSubmit}>
          <FieldSet disabled={pending} className="min-w-0"><FieldGroup className="gap-4">{children}</FieldGroup></FieldSet>
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={pending || blocked}>
              {pending && <Spinner data-icon="inline-start" aria-hidden="true" />}
              {pending ? "Đang lưu…" : action}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function WalletField({ label, registration, error, excludedId, excludedIds, disbursement }: {
  label: string;
  registration: UseFormRegisterReturn;
  error?: string;
  disbursement?: boolean;
  excludedId?: string;
  excludedIds?: ReadonlySet<string>;
}) {
  const loadWalletOptions = useWalletStore(state => state.loadWalletOptions);
  const { result, refresh } = useRequest(loadWalletOptions, "Không thể tải danh sách ví.");
  if (!result || result.error) return <LoadMessage error={result?.error} retry={refresh} />;

  // GET /wallets chỉ trả ví hoạt động và không gửi trường isActive.
  const wallets = (result.data ?? []).filter(
    (wallet) => wallet.id !== excludedId && !excludedIds?.has(wallet.id)
      && (!disbursement || (wallet.type !== "CREDIT" && wallet.type !== "SAVING")),
  );
  return (
    <Field label={label} error={error}>
      {(props) => (
        <NativeSelect {...props} {...registration} className="w-full">
          <NativeSelectOption value="">{wallets.length ? "Chọn ví" : "Chưa có ví khả dụng"}</NativeSelectOption>
          {wallets.map((wallet) => (
            <NativeSelectOption key={wallet.id} value={wallet.id}>{wallet.name} · {money(wallet.balance)}</NativeSelectOption>
          ))}
        </NativeSelect>
      )}
    </Field>
  );
}
