import { useRef } from "react";
import { motion } from "motion/react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Loader2, ScanLine, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const chatFormSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập câu hỏi hoặc yêu cầu.")
    .max(2000, "Tin nhắn tối đa 2000 ký tự."),
});

type ChatFormValues = z.infer<typeof chatFormSchema>;

interface AiChatInputBarProps {
  isStreaming: boolean;
  onSendMessage: (text: string) => Promise<void>;
  onOpenScanner: () => void;
  onScanImage?: (file: File) => Promise<unknown>;
  isScanning: boolean;
}

export default function AiChatInputBar({
  isStreaming,
  onSendMessage,
  onOpenScanner,
  onScanImage,
  isScanning,
}: AiChatInputBarProps) {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ChatFormValues>({
    resolver: zodResolver(chatFormSchema),
    defaultValues: { message: "" },
  });

  const hasText = Boolean(watch("message")?.trim());

  const onSubmit = async (values: ChatFormValues) => {
    const text = values.message;
    reset();
    await onSendMessage(text);
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (!onScanImage || isStreaming || isScanning) return;
    const item = Array.from(e.clipboardData.items).find((i) =>
      i.type.startsWith("image/")
    );
    const file = item?.getAsFile();
    if (!file) return;
    e.preventDefault();
    await onScanImage(file);
  };

  const handleAttachImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !onScanImage || isStreaming || isScanning) return;
    await onScanImage(file);
  };

  return (
    <div className="shrink-0 border-t border-border bg-card px-3 py-2.5 sm:px-4">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-1.5"
      >
        <input
          ref={imageInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleAttachImage}
        />
        <div className="flex items-center gap-2 rounded-2xl border border-border bg-background/80 p-1.5 shadow-xs transition-colors focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/15">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 shrink-0 rounded-xl lg:hidden"
            disabled={isStreaming || isScanning}
            aria-label="Quét hóa đơn"
            aria-haspopup="dialog"
            onClick={onOpenScanner}
          >
            {isScanning ? <Loader2 className="size-4 animate-spin" /> : <ScanLine className="size-4" />}
          </Button>
          {onScanImage && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="hidden size-9 shrink-0 rounded-xl text-muted-foreground hover:text-foreground lg:inline-flex"
              disabled={isStreaming || isScanning}
              aria-label="Đính kèm ảnh hóa đơn"
              title="Đính kèm ảnh hóa đơn"
              onClick={() => imageInputRef.current?.click()}
            >
              {isScanning ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
            </Button>
          )}
          <Input
            {...register("message")}
            aria-label="Tin nhắn"
            enterKeyHint="send"
            placeholder="Nhắn cho MoniQ AI… (có thể dán hoặc kéo ảnh hóa đơn)"
            disabled={isStreaming}
            onPaste={handlePaste}
            className="h-9 min-w-0 flex-1 border-0 bg-transparent px-2 text-base shadow-none focus-visible:ring-0 md:text-base lg:text-sm"
          />
          <motion.div
            animate={{ scale: hasText || isStreaming ? 1 : 0.92, opacity: hasText || isStreaming ? 1 : 0.65 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
          >
            <Button
              type="submit"
              size="icon"
              className={cn("size-9 shrink-0 rounded-xl", hasText && "shadow-xs")}
              disabled={isStreaming}
              aria-label="Gửi tin nhắn"
            >
              {isStreaming ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </motion.div>
        </div>
        {errors.message && (
          <p className="px-2 text-xs text-destructive">{errors.message.message}</p>
        )}
      </form>
    </div>
  );
}
