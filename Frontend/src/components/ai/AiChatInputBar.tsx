import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ScanLine, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
  isScanning: boolean;
}

export default function AiChatInputBar({
  isStreaming,
  onSendMessage,
  onOpenScanner,
  isScanning,
}: AiChatInputBarProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChatFormValues>({
    resolver: zodResolver(chatFormSchema),
    defaultValues: { message: "" },
  });

  const onSubmit = async (values: ChatFormValues) => {
    const text = values.message;
    reset();
    await onSendMessage(text);
  };

  return (
    <div className="shrink-0 border-t border-border bg-card px-3 py-2 sm:px-4">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-1.5"
      >
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon" className="size-11 shrink-0 rounded-xl lg:hidden"
            disabled={isStreaming || isScanning} aria-label="Quét hóa đơn" aria-haspopup="dialog" onClick={onOpenScanner}>
            {isScanning ? <Loader2 className="size-5 animate-spin" /> : <ScanLine className="size-5" />}
          </Button>
          <Input
            {...register("message")}
            aria-label="Tin nhắn"
            enterKeyHint="send"
            placeholder="Nhắn cho MoniQ AI…"
            disabled={isStreaming}
            className="h-11 min-w-0 flex-1 rounded-xl text-base md:text-base lg:text-sm"
          />
          <Button type="submit" size="icon" className="size-11 shrink-0 rounded-xl" disabled={isStreaming} aria-label="Gửi tin nhắn">
            {isStreaming ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
        {errors.message && (
          <p className="text-xs text-destructive">{errors.message.message}</p>
        )}
      </form>
    </div>
  );
}
