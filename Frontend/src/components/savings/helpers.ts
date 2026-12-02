import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/errorHandler";

const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const dateFormat = new Intl.DateTimeFormat("vi-VN");

export const money = (amount: number) => currency.format(amount);
export const shortDate = (value?: string) =>
  value ? dateFormat.format(new Date(value.slice(0, 10) + "T00:00:00")) : "Không thời hạn";
export const selectClass = "h-9 w-full rounded-md border border-input bg-background px-2 text-sm";
export const isWholeAmount = (value: string) => /^\d+$/.test(value) && Number.isSafeInteger(Number(value));

export function fieldText(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

type RequestState<T> = { data: T; error?: never } | { data?: never; error: string };

export function useRequest<T>(load: (signal: AbortSignal) => Promise<T>, fallback: string) {
  const [request, setRequest] = useState<{ state: RequestState<T>; version: number; load: typeof load }>();
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setRequest({ state: { data }, version, load });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setRequest({ state: { error: getErrorMessage(error, fallback) }, version, load });
        }
      },
    );
    return () => controller.abort();
  }, [load, fallback, version]);

  return {
    result: request?.version === version && request.load === load ? request.state : undefined,
    refresh: () => setVersion((current) => current + 1),
  };
}
