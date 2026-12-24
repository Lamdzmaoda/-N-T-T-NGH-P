import { useState } from "react";
import { useNavigate } from "react-router";
import { ArrowRight, MessageSquare, Monitor, Moon, Palette, ShieldCheck, Sparkles, Sun, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import ChangePasswordForm from "@/components/profile/ChangePasswordForm";
import ProfileAvatarCard from "@/components/profile/ProfileAvatarCard";
import ProfileInfoForm from "@/components/profile/ProfileInfoForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/lib/errorHandler";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/stores/useAuthStore";
import { usePreferencesStore, type ThemeMode } from "@/stores/usePreferencesStore";

type SettingsTab = "appearance" | "account" | "security" | "support";

const NAV_ITEMS: { id: SettingsTab; label: string; desc: string; icon: typeof Palette }[] = [
  {
    id: "appearance",
    label: "Giao diện & Hiệu ứng",
    desc: "Chủ đề sáng tối, chuyển động",
    icon: Palette,
  },
  {
    id: "account",
    label: "Hồ sơ cá nhân",
    desc: "Ảnh đại diện, thông tin hiển thị",
    icon: UserRound,
  },
  {
    id: "security",
    label: "Bảo mật",
    desc: "Mật khẩu & phương thức đăng nhập",
    icon: ShieldCheck,
  },
  {
    id: "support",
    label: "Liên hệ & góp ý",
    desc: "Báo lỗi, gửi ý kiến phản hồi",
    icon: MessageSquare,
  },
];

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Sáng", icon: Sun },
  { value: "dark", label: "Tối", icon: Moon },
  { value: "system", label: "Hệ thống", icon: Monitor },
];

export default function SettingsPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<SettingsTab>("appearance");
  const { user, clearState } = useAuthStore();
  const isGoogleAccount = user?.provider === "GOOGLE";
  const { theme, motionEnabled, setTheme, setMotionEnabled } = usePreferencesStore();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);

  const expectedUsername = user?.username ?? "";
  const canConfirmDelete = expectedUsername.length > 0 && deleteConfirm.trim() === expectedUsername;

  const handleDeleteAccount = async () => {
    if (!canConfirmDelete) return;
    setDeleting(true);
    try {
      await authService.deleteMyAccount(deleteConfirm.trim());
      try {
        await authService.signOut();
      } catch {
        // Phiên có thể đã hết hiệu lực sau khi vô hiệu hóa tài khoản
      }
      clearState();
      localStorage.removeItem("token");
      toast.success("Tài khoản của bạn đã được xóa vĩnh viễn.");
      navigate("/signin", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa tài khoản. Vui lòng thử lại."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex h-screen min-w-0 flex-col overflow-hidden bg-background">
        <DashboardHeader />

        <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="dash-enter mx-auto flex max-w-5xl flex-col gap-6">
            <header className="flex flex-col gap-1 border-b border-border pb-4">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Cài đặt</h1>
              <p className="text-sm text-muted-foreground">
                Tùy chỉnh giao diện sáng/tối, hiệu ứng chuyển động và thông tin tài khoản MONIQ.
              </p>
            </header>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <nav aria-label="Nhóm cài đặt" className="flex flex-row gap-2 overflow-x-auto lg:col-span-3 lg:flex-col">
                {NAV_ITEMS.map(({ id, label, desc, icon: Icon }) => {
                  const active = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveTab(id)}
                      className={cn(
                        "flex shrink-0 cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors",
                        active
                          ? "border-primary/40 bg-primary/10 text-primary"
                          : "border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      )}
                    >
                      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold">{label}</span>
                        <span className="hidden text-xs text-muted-foreground lg:block">{desc}</span>
                      </div>
                    </button>
                  );
                })}
              </nav>

              <div className="flex flex-col gap-5 lg:col-span-9">
                {activeTab === "appearance" && (
                  <Card className="rounded-xl border border-border">
                    <CardHeader className="border-b border-border pb-4">
                      <CardTitle className="text-base">Giao diện &amp; Hiệu ứng</CardTitle>
                      <CardDescription>
                        Thay đổi được áp dụng ngay lập tức và lưu tự động trên trình duyệt này.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col divide-y divide-border pt-2">
                      <div className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-sm font-medium text-foreground">Chế độ màu sắc</span>
                          <span className="text-xs text-muted-foreground">
                            Chọn giao diện Sáng, Tối hoặc tự động theo hệ điều hành.
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 p-1">
                          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
                            <Button
                              key={value}
                              type="button"
                              size="sm"
                              variant={theme === value ? "default" : "ghost"}
                              className="h-7 gap-1.5 px-2.5 text-xs"
                              onClick={() => setTheme(value)}
                            >
                              <Icon className="h-3.5 w-3.5" />
                              {label}
                            </Button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 py-4">
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Sparkles className="h-4 w-4" />
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-medium text-foreground">
                              Hiệu ứng chuyển động &amp; nền Aurora
                            </span>
                            <span className="text-xs text-muted-foreground">
                              Tắt tùy chọn này nếu bạn muốn giao diện phản hồi tức thì, nhẹ máy và giảm chuyển động.
                            </span>
                          </div>
                        </div>
                        <Switch
                          checked={motionEnabled}
                          onCheckedChange={setMotionEnabled}
                          aria-label="Bật tắt hiệu ứng chuyển động"
                        />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {activeTab === "account" && (
                  <div className="flex flex-col gap-5">
                    <ProfileAvatarCard />
                    <ProfileInfoForm />
                  </div>
                )}

                {activeTab === "security" && (
                  <>
                    {isGoogleAccount ? (
                      <Card className="rounded-xl border border-border">
                        <CardHeader>
                          <CardTitle className="text-base">Đăng nhập qua Google</CardTitle>
                          <CardDescription>
                            Tài khoản của bạn đang xác thực bằng Google OAuth2 nên không cần mật khẩu riêng trên MONIQ.
                          </CardDescription>
                        </CardHeader>
                      </Card>
                    ) : (
                      <ChangePasswordForm />
                    )}

                    <Card className="rounded-xl border border-destructive/40 bg-destructive/5">
                      <CardHeader className="border-b border-destructive/20 pb-4">
                        <CardTitle className="text-base text-destructive">Xóa vĩnh viễn tài khoản</CardTitle>
                        <CardDescription>
                          Toàn bộ thông tin cá nhân sẽ bị ẩn danh hóa, email và tên đăng nhập được giải phóng để đăng ký mới. Hành động này không thể hoàn tác.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-4">
                        <p className="text-xs text-muted-foreground">
                          Dữ liệu công nợ trong các nhóm chi tiêu chung sẽ được ẩn danh để không làm lệch sổ của thành viên khác.
                        </p>
                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() => {
                            setDeleteConfirm("");
                            setDeleteOpen(true);
                          }}
                          className="gap-1.5"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                          Xóa tài khoản
                        </Button>
                      </CardContent>
                    </Card>
                  </>
                )}

                {activeTab === "support" && (
                  <Card className="rounded-xl border border-border">
                    <CardHeader className="border-b border-border pb-4">
                      <CardTitle className="text-base">Liên hệ &amp; góp ý</CardTitle>
                      <CardDescription>
                        Gửi phản hồi, báo lỗi hoặc đề xuất tính năng mới cho đội ngũ phát triển MoniQ.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-foreground">Trang gửi phản hồi &amp; hỗ trợ</p>
                        <p className="text-xs text-muted-foreground">
                          Ý kiến của bạn sẽ được gửi trực tiếp tới quản trị viên để xử lý sớm nhất.
                        </p>
                      </div>
                      <Button type="button" onClick={() => navigate("/contact")} className="gap-1.5">
                        Mở trang Liên hệ &amp; góp ý
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </main>
      </SidebarInset>

      <Dialog open={deleteOpen} onOpenChange={(open) => !deleting && setDeleteOpen(open)}>
        <DialogContent className="border-border bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive">Xác nhận xóa vĩnh viễn tài khoản</DialogTitle>
            <DialogDescription>
              Hành động này sẽ vô hiệu hóa tài khoản và ẩn danh hóa toàn bộ thông tin cá nhân của bạn, không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="delete-account-confirm" className="text-xs text-foreground">
              Nhập chính xác tên đăng nhập <strong className="font-mono text-destructive">{expectedUsername}</strong> để xác nhận:
            </Label>
            <Input
              id="delete-account-confirm"
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder={expectedUsername}
              disabled={deleting}
              autoComplete="off"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Hủy
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={!canConfirmDelete || deleting}
              onClick={() => void handleDeleteAccount()}
            >
              {deleting ? "Đang xóa..." : "Xác nhận xóa vĩnh viễn"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}