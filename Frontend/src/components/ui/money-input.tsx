import { useCallback, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { cn } from "cn";
import { Input } from "./input";

function parseMoney(text: string) {
  const trimmed = text.trim();
  if (!/^-?(?:(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d*)?|,\d+)$/.test(trimmed)) {
    return "";
  }
  return trimmed.replaceAll(".", "").replace(",", ".");
}

function normalizeDecimal(raw: string) {
  const negative = raw.startsWith("-");
  const [whole, fraction = ""] = (negative ? raw.slice(1) : raw).split(".");
  const integer = whole.replace(/^0+/, "") || "0";
  const decimals = fraction.replace(/0+$/, "");
  const sign = negative && (integer !== "0" || decimals) ? "-" : "";
  return decimals ? sign + integer + "." + decimals : sign + integer;
}

function parseExactNumber(raw: string) {
  if (raw === "") return Number.NaN;

  const amount = Number(raw);
  if (!Number.isSafeInteger(Math.trunc(amount)) || String(amount) !== normalizeDecimal(raw)) {
    return Number.NaN;
  }
  return amount;
}

function formatMoney(raw: string) {
  if (!raw) return "";
  const negative = raw.startsWith("-");
  const unsigned = negative ? raw.slice(1) : raw;
  const [whole, fraction] = unsigned.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const formatted = fraction === undefined ? grouped : grouped + "," + fraction;
  return negative ? "-" + formatted : formatted;
}

function formatDraftInput(text: string) {
  const stripped = text.replaceAll(".", "").replace(/[^\d,-]/g, "");
  const negative = stripped.startsWith("-");
  const unsigned = stripped.replaceAll("-", "");
  const commaIndex = unsigned.indexOf(",");
  const wholeRaw = commaIndex === -1 ? unsigned : unsigned.slice(0, commaIndex);
  const fractionRaw = commaIndex === -1 ? undefined : unsigned.slice(commaIndex + 1).replaceAll(",", "");
  const whole = wholeRaw.replace(/^0+(?=\d)/, "");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const prefix = negative ? "-" : "";
  return fractionRaw === undefined ? prefix + grouped : prefix + grouped + "," + fractionRaw;
}

function countCharsBeforeCaret(text: string, caret: number) {
  return text.slice(0, caret).replace(/[^\d,-]/g, "").length;
}

function findCaretPosition(formatted: string, targetCount: number) {
  if (targetCount <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (formatted[i] !== ".") {
      seen++;
      if (seen === targetCount) {
        return i + 1;
      }
    }
  }
  return formatted.length;
}

type MoneyInputProps = Omit<
  ComponentProps<typeof Input>,
  "type" | "inputMode" | "value" | "onChange"
> & ({
  value: number | undefined;
  onValueChange: (value: number) => void;
  asNumber: true;
} | {
  value: string;
  onValueChange: (value: string) => void;
  asNumber?: false;
});

export function MoneyInput(props: MoneyInputProps) {
  const { value, onValueChange, asNumber, onBlur, onFocus, className, ref, ...inputProps } = props;
  const [draft, setDraft] = useState<string>();
  const composing = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingCaretChars = useRef<number | null>(null);
  const attachInputRef = useCallback((element: HTMLInputElement | null) => {
    inputRef.current = element;
    if (typeof ref === "function") {
      const cleanup = ref(element);
      if (cleanup) {
        return () => {
          inputRef.current = null;
          cleanup();
        };
      }
    } else if (ref) {
      ref.current = element;
    }
  }, [ref]);

  const rawValue = asNumber
    ? typeof value === "number" && Number.isFinite(value) ? String(value) : ""
    : value;
  const display = formatMoney(rawValue);

  useLayoutEffect(() => {
    if (pendingCaretChars.current === null || !inputRef.current || draft === undefined) return;
    const pos = findCaretPosition(draft, pendingCaretChars.current);
    inputRef.current.setSelectionRange(pos, pos);
    pendingCaretChars.current = null;
  }, [draft]);

  function updateValue(text: string) {
    const raw = parseMoney(text);
    if (asNumber) {
      onValueChange(parseExactNumber(raw));
    } else {
      onValueChange(raw);
    }
  }

  function applyFormattedChange(rawInput: string, caret: number | null) {
    if (caret !== null) {
      pendingCaretChars.current = countCharsBeforeCaret(rawInput, caret);
    }
    const formatted = formatDraftInput(rawInput);
    setDraft(formatted);
    updateValue(formatted);
  }

  return (
    <Input
      {...inputProps}
      ref={attachInputRef}
      type="text"
      inputMode="decimal"
      className={cn(className, "text-left tabular-nums")}
      placeholder={draft !== undefined && inputProps.placeholder === "0" ? undefined : inputProps.placeholder}
      value={draft ?? display}
      onFocus={(event) => {
        setDraft(rawValue === "0" ? "" : formatMoney(rawValue));
        onFocus?.(event);
      }}
      onBlur={(event) => {
        if (composing.current) {
          composing.current = false;
          updateValue(event.currentTarget.value);
        }
        pendingCaretChars.current = null;
        setDraft(undefined);
        onBlur?.(event);
      }}
      onCompositionStart={(event) => {
        composing.current = true;
        inputProps.onCompositionStart?.(event);
      }}
      onCompositionEnd={(event) => {
        if (composing.current) {
          composing.current = false;
          applyFormattedChange(event.currentTarget.value, event.currentTarget.selectionStart);
        }
        inputProps.onCompositionEnd?.(event);
      }}
      onChange={(event) => {
        const text = event.currentTarget.value;
        if (composing.current) {
          setDraft(text);
          return;
        }
        applyFormattedChange(text, event.currentTarget.selectionStart);
      }}
    />
  );
}
