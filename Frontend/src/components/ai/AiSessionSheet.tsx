import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { MessageSquare, Pencil, Plus, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { AiSessionItem } from "@/types/ai";

const renameSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Tiêu đề không được để trống")
    .max(120, "Tiêu đề tối đa 120 ký tự"),
});

type RenameFormValues = z.infer<typeof renameSchema>;

interface AiSessionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessions: AiSessionItem[];
  activeSessionId: string | null;
  isStreaming: boolean;
  onSelectSession: (sessionId: string) => void;
  onCreateSession: () => void;
  onRenameSession: (sessionId: string, title: string) => Promise<void>;
  onDeleteSession: (sessionId: string) => Promise<void>;
}

export default function AiSessionSheet({
  open,
  onOpenChange,
  sessions,
  activeSessionId,
  isStreaming,
  onSelectSession,
  onCreateSession,
  onRenameSession,
  onDeleteSession,
}: AiSessionSheetProps) {
  const [editingSession, setEditingSession] = useState<AiSessionItem | null>(null);

  const form = useForm<RenameFormValues>({
    resolver: zodResolver(renameSchema),
    defaultValues: { title: "" },
  });

  useEffect(() => {
    if (editingSession) {
      form.reset({ title: editingSession.title });
    }
  }, [editingSession, form]);

  const handleRenameSubmit = async (values: RenameFormValues) => {
    if (!editingSession) return;
    await onRenameSession(editingSession.id, values.title);
    setEditingSession(null);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="flex w-full max-w-full flex-col sm:w-96">
          <SheetHeader className="shrink-0 border-b border-border pb-3">
            <SheetTitle>Lịch sử trò chuyện</SheetTitle>
            <SheetDescription>
              Chọn hoặc tạo phiên trò chuyện mới với MoniQ AI
            </SheetDescription>
          </SheetHeader>

          <div className="shrink-0 py-3">
            <Button
              type="button"
              className="w-full"
              disabled={isStreaming}
              onClick={() => {
                onCreateSession();
                onOpenChange(false);
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Cuộc trò chuyện mới
            </Button>
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
            {sessions.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                Chưa có phiên trò chuyện nào.
              </p>
            ) : (
              sessions.map((session) => {
                const isActive = session.id === activeSessionId;
                return (
                  <div
                    key={session.id}
                    className={cn(
                      "group flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition-colors",
                      isActive
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border bg-card text-card-foreground hover:bg-muted/50"
                    )}
                  >
                    <button
                      type="button"
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      onClick={() => {
                        onSelectSession(session.id);
                        onOpenChange(false);
                      }}
                    >
                      <MessageSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="truncate font-medium">{session.title}</span>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => setEditingSession(session)}
                        aria-label="Đổi tên phiên"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        disabled={isStreaming}
                        onClick={() => onDeleteSession(session.id)}
                        aria-label="Xóa phiên"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Dialog
        open={Boolean(editingSession)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setEditingSession(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Đổi tên phiên trò chuyện</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleRenameSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Input
                {...form.register("title")}
                placeholder="Nhập tiêu đề mới..."
                autoFocus
              />
              {form.formState.errors.title && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingSession(null)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                Lưu
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
