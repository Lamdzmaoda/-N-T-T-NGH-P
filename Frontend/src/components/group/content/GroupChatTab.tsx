import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Loader2, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/useAuthStore";
import type { GroupMessage } from "@/types/group";
import { toast } from "sonner";
import { UserAvatar } from "@/components/auth/UserAvatar";

const chatSchema = z.object({
  content: z.string().trim().max(2000, "Tối đa 2000 ký tự"),
});

export function GroupChatTab({
  messages,
  sending,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  onSend,
}: {
  messages: GroupMessage[];
  sending: boolean;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  onSend: (content: string, file?: File | null) => Promise<boolean>;
}) {
  const currentUserId = useAuthStore((s) => s.user?.id);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const prevLastIdRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<z.infer<typeof chatSchema>>({
    resolver: zodResolver(chatSchema),
    defaultValues: { content: "" },
  });

  useEffect(() => {
    const lastId = messages[messages.length - 1]?.id ?? null;
    if (lastId && lastId !== prevLastIdRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevLastIdRef.current = lastId;
  }, [messages]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const clearSelectedFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };
  function formatMessageTime(iso?: string): string {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";

    const now = new Date();
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    const time = date.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });

    if (isToday) return time;

    const day = date.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
    });
    return `${day} ${time}`;
  }
  const TIME_GAP_MS = 10 * 60 * 1000; // 10 phút

  function shouldShowTimeDivider(prevIso?: string, currIso?: string): boolean {
    if (!currIso) return false;
    if (!prevIso) return true;
    const prev = new Date(prevIso);
    const curr = new Date(currIso);
    if (Number.isNaN(prev.getTime()) || Number.isNaN(curr.getTime()))
      return false;

    const isNewDay =
      prev.getDate() !== curr.getDate() ||
      prev.getMonth() !== curr.getMonth() ||
      prev.getFullYear() !== curr.getFullYear();

    return isNewDay || curr.getTime() - prev.getTime() >= TIME_GAP_MS;
  }

  function formatDividerTime(iso?: string): string {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";

    const now = new Date();
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    const time = date.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });

    if (isToday) return `${time} Hôm nay`;

    const day = date.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
    });
    return `${time} ${day}`;
  }
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Ảnh vượt quá 5MB, vui lòng chọn ảnh nhỏ hơn.");
      e.target.value = "";
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    clearErrors("content");
  };

  const handleSend = async (values: z.infer<typeof chatSchema>) => {
    if (!values.content && !selectedFile) {
      setError("content", { message: "Nhập tin nhắn hoặc chọn ảnh để gửi" });
      return;
    }
    const text = values.content;
    const fileToSend = selectedFile;
    reset();
    clearSelectedFile();
    await onSend(text, fileToSend);
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-border bg-muted/20 p-3">
        {messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">
            Chưa có tin nhắn nào. Hãy bắt đầu thảo luận về các khoản chi của
            nhóm!
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {hasMore && onLoadMore && (
              <div className="flex justify-center pb-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={loadingMore}
                  onClick={onLoadMore}
                >
                  {loadingMore ? "Đang tải..." : "Tải tin nhắn cũ hơn"}
                </Button>
              </div>
            )}
            {messages.map((msg, idx) => {
              const isMine = currentUserId !== undefined && msg.senderUserId === currentUserId;
              const prevMsg = idx > 0 ? messages[idx - 1] : null;
              const nextMsg = idx < messages.length - 1 ? messages[idx + 1] : null;

              const showDivider = shouldShowTimeDivider(prevMsg?.createdAt, msg.createdAt);
              const nextHasDivider = nextMsg
                ? shouldShowTimeDivider(msg.createdAt, nextMsg.createdAt)
                : false;

              if (msg.systemMessage) {
                return (
                  <div key={msg.id} className="flex flex-col">
                    {showDivider && msg.createdAt && (
                      <div className="my-2 flex justify-center">
                        <span className="rounded-full bg-muted px-3 py-0.5 text-xs text-muted-foreground">
                          {formatDividerTime(msg.createdAt)}
                        </span>
                      </div>
                    )}
                    <div className="my-1 flex justify-center px-2">
                      <span className="rounded-full border border-border bg-muted/50 px-3 py-1 text-center text-xs text-muted-foreground">
                        {msg.content}
                      </span>
                    </div>
                  </div>
                );
              }

              const isFirstInGroup =
                showDivider ||
                !prevMsg ||
                Boolean(prevMsg.systemMessage) ||
                prevMsg.senderUserId !== msg.senderUserId;
              const isLastInGroup =
                nextHasDivider ||
                !nextMsg ||
                Boolean(nextMsg.systemMessage) ||
                nextMsg.senderUserId !== msg.senderUserId;

              return (
                <div key={msg.id} className="flex flex-col">
                  {showDivider && msg.createdAt && (
                    <div className="my-2 flex justify-center">
                      <span className="rounded-full bg-muted px-3 py-0.5 text-xs text-muted-foreground">
                        {formatDividerTime(msg.createdAt)}
                      </span>
                    </div>
                  )}

                  <div
                    className={cn(
                      "flex gap-2",
                      isMine ? "justify-end" : "items-start justify-start",
                      !isFirstInGroup && "mt-0.5",
                    )}
                  >
                    {!isMine && (
                      <div className="w-8 shrink-0">
                        {isFirstInGroup && (
                          <UserAvatar
                            src={msg.senderAvatarUrl}
                            name={msg.senderDisplayName}
                            size="sm"
                          />
                        )}
                      </div>
                    )}

                    <div
                      className={cn(
                        "flex max-w-md flex-col gap-1",
                        isMine ? "items-end" : "items-start",
                      )}
                    >
                      {!isMine && isFirstInGroup && (
                        <span className="px-1 text-xs font-medium text-muted-foreground">
                          {msg.senderDisplayName}
                        </span>
                      )}
                      <div
                        className={cn(
                          "flex flex-col gap-1.5 whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm",
                          isMine
                            ? "bg-primary text-primary-foreground"
                            : "border border-border bg-card text-card-foreground",
                        )}
                      >
                        {msg.imageUrl && (
                          <a
                            href={msg.imageUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <img
                              src={msg.imageUrl}
                              alt="Ảnh đính kèm"
                              className="max-h-60 w-auto rounded-lg object-cover"
                            />
                          </a>
                        )}
                        {msg.content && <span>{msg.content}</span>}
                        {isLastInGroup && msg.createdAt && (
                          <span
                            className={cn(
                              "self-end text-xs leading-none",
                              isMine
                                ? "text-primary-foreground/75"
                                : "text-muted-foreground",
                            )}
                          >
                            {formatMessageTime(msg.createdAt)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit(handleSend)}
        className="flex shrink-0 flex-col gap-2"
      >
        {previewUrl && (
          <div className="relative w-fit rounded-lg border border-border bg-card p-1">
            <img
              src={previewUrl}
              alt="Xem trước"
              className="h-20 w-auto rounded-md object-cover"
            />
            <Button
              type="button"
              variant="secondary"
              size="icon"
              className="absolute -right-2 -top-2 h-5 w-5 rounded-full"
              onClick={clearSelectedFile}
              aria-label="Bỏ chọn ảnh"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/heic"
            className="hidden"
            onChange={handleFileChange}
            disabled={sending}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={sending}
            onClick={() => fileInputRef.current?.click()}
            aria-label="Chọn ảnh"
          >
            <ImagePlus className="h-4 w-4" />
          </Button>
          <Input
            {...register("content")}
            placeholder="Nhắn tin cho cả nhóm..."
            disabled={sending}
          />
          <Button
            type="submit"
            size="icon"
            disabled={sending}
            aria-label="Gửi tin nhắn nhóm"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
        {errors.content && (
          <p className="text-xs text-destructive">{errors.content.message}</p>
        )}
      </form>
    </div>
  );
}
