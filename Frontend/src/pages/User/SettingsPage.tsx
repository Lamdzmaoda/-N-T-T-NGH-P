import { useState } from "react";
import { Monitor, Moon, Palette, ShieldCheck, Sparkles, Sun, UserRound } from "lucide-react";
import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import ChangePasswordForm from "@/components/profile/ChangePasswordForm";
import ProfileAvatarCard from "@/components/profile/ProfileAvatarCard";
import ProfileInfoForm from "@/components/profile/ProfileInfoForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/useAuthStore";
import { usePreferencesStore, type ThemeMode } from "@/stores/usePreferencesStore";

type SettingsTab = "appearance" | "account" | "security";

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
];

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Sáng", icon: Sun },
  { value: "dark", label: "Tối", icon: Moon },
  { value: "system", label: "Hệ thống", icon: Monitor },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("appearance");
  const { user } = useAuthStore();
  const isGoogleAccount = user?.provider === "GOOGLE";
  const { theme, motionEnabled, setTheme, setMotionEnabled } = usePreferencesStore();

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex h-screen min-w-0 flex-col overflow-hidden bg-background">
        <DashboardHeader />

        <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="mx-auto flex max-w-5xl flex-col gap-6">
            <header className="flex flex-col gap-1 border-b border-border pb-4">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Cài đặt</h1>
              <p className="text-sm text-muted-foreground">
                Tùy chỉnh giao diện sáng/tối, hiệu ứng chuyển động và thông tin tài khoản FinFlow.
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
                            Tài khoản của bạn đang xác thực bằng Google OAuth2 nên không cần mật khẩu riêng trên FinFlow.
                          </CardDescription>
                        </CardHeader>
                      </Card>
                    ) : (
                      <ChangePasswordForm />
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}