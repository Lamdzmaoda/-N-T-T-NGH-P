/* Lucian UX/UI Prompt #436 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#436 */
import { useState } from "react";
import { LogOut } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuthStore } from "@/stores/useAuthStore";
import "@/styles/auth/logout-dialog.css";

type LogoutDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function LogoutDialog({ open, onOpenChange }: LogoutDialogProps) {
  const { signOut } = useAuthStore();
  const [phase, setPhase] = useState<"idle" | "busy" | "leaving">("idle");

  const handleConfirm = async () => {
    if (phase !== "idle") return;
    setPhase("busy");
    try {
      await signOut();
    } catch {
      setPhase("idle");
      return;
    }
    setPhase("leaving");
    await new Promise((resolve) => setTimeout(resolve, 420));
    onOpenChange(false);
    window.location.replace("/signin");
    setPhase("idle");
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (phase === "idle") onOpenChange(next);
      }}
    >
        <DialogContent
            showCloseButton={false}
            className="auth436 w-fit max-w-fit sm:max-w-fit border-0 bg-transparent p-0 shadow-none ring-0"
        >
        <div className="auth436-card" data-phase={phase}>
          <div className="auth436-icon" aria-hidden="true">
            <LogOut className="size-9" />
          </div>

          <DialogHeader className="gap-1.5">
            <DialogTitle className="auth436-title">
              Đăng xuất khỏi MoniQ?
            </DialogTitle>
            <DialogDescription className="auth436-desc">
              Phiên làm việc hiện tại sẽ kết thúc. Bạn cần đăng nhập lại để tiếp
              tục quản lý tài chính.
            </DialogDescription>
          </DialogHeader>

          <div className="auth436-actions">
            <button
              type="button"
              className="auth436-no"
              onClick={() => onOpenChange(false)}
              disabled={phase !== "idle"}
            >
              Ở lại
            </button>
            <button
              type="button"
              className="auth436-ok"
              onClick={handleConfirm}
              disabled={phase !== "idle"}
            >
              {phase === "idle" ? "Đăng xuất" : "Đang đăng xuất"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
