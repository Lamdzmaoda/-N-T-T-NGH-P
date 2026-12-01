import { useRef, useState, type ComponentProps } from "react";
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
  const [whole, fraction] = raw.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return fraction === undefined ? grouped : grouped + "," + fraction;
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
  const { value, onValueChange, asNumber, onBlur, onFocus, ...inputProps } = props;
  const [draft, setDraft] = useState<string>();
  const [atEnd, setAtEnd] = useState(false);
  const [compositionActive, setCompositionActive] = useState(false);
  const composing = useRef(false);
  const rawValue = asNumber
    ? typeof value === "number" && Number.isFinite(value) ? String(value) : ""
    : value;
  const display = formatMoney(rawValue);
  const parsedDraft = draft === undefined ? "" : parseMoney(draft);
  const preview = asNumber && !Number.isFinite(parseExactNumber(parsedDraft))
    ? ""
    : formatMoney(parsedDraft);
  const showFormatted = atEnd && !compositionActive && preview && preview !== draft;

  function trackSelection(input: HTMLInputElement) {
    setAtEnd(input.selectionStart === input.value.length && input.selectionEnd === input.value.length);
  }

  function updateValue(text: string) {
    const raw = parseMoney(text);
    if (asNumber) {
      onValueChange(parseExactNumber(raw));
    } else {
      onValueChange(raw);
    }
  }

  return (
    <div className="relative min-w-0 flex-1">
      <Input
        {...inputProps}
        type="text"
        inputMode="decimal"
        className={cn(inputProps.className, "text-right tabular-nums", showFormatted && "text-transparent caret-foreground")}
        placeholder={draft !== undefined && inputProps.placeholder === "0" ? undefined : inputProps.placeholder}
        value={draft ?? display}
        onFocus={(event) => {
          setDraft(rawValue === "0" ? "" : rawValue.replace(".", ","));
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setCompositionActive(false);
          if (composing.current) {
            composing.current = false;
            updateValue(event.currentTarget.value);
          }
          setDraft(undefined);
          onBlur?.(event);
        }}
        onCompositionStart={(event) => {
          composing.current = true;
          setCompositionActive(true);
          inputProps.onCompositionStart?.(event);
        }}
        onCompositionEnd={(event) => {
          setCompositionActive(false);
          if (composing.current) {
            composing.current = false;
            const text = event.currentTarget.value;
            setDraft(text);
            trackSelection(event.currentTarget);
            updateValue(text);
          }
          inputProps.onCompositionEnd?.(event);
        }}
        onChange={(event) => {
          const text = event.currentTarget.value;
          setDraft(text);
          trackSelection(event.currentTarget);
          if (!composing.current) updateValue(text);
        }}
        onSelect={(event) => {
          trackSelection(event.currentTarget);
          inputProps.onSelect?.(event);
        }}
      />
      {showFormatted && (
        <Input
          aria-hidden="true"
          tabIndex={-1}
          readOnly
          value={preview}
          className={cn(inputProps.className, "pointer-events-none absolute inset-0 border-transparent bg-transparent text-right tabular-nums dark:bg-transparent")}
        />
      )}
    </div>
  );
}
