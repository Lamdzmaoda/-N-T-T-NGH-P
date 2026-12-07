import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Send } from "lucide-react";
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
}

export default function AiChatInputBar({
  isStreaming,
  onSendMessage,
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
    <div className="shrink-0 border-t border-border bg-background p-3">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-1.5"
      >
        <div className="flex items-center gap-2">
          <Input
            {...register("message")}
            placeholder="Hỏi cố vấn tài chính hoặc gõ 'ăn phở 45k'..."
            disabled={isStreaming}
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={isStreaming} aria-label="Gửi tin nhắn">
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