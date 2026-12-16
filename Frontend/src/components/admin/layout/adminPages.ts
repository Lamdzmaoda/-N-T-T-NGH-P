import { FileText, FolderTree, LayoutDashboard, Mail, ScrollText, ShieldCheck, Users } from "lucide-react";

export const adminPages = [
  { path: "/admin", label: "Tổng quan", icon: LayoutDashboard },
  { path: "/admin/users", label: "Tài khoản", icon: Users },
  { path: "/admin/categories", label: "Danh mục", icon: FolderTree },
  { path: "/admin/roles", label: "Vai trò & Quyền", icon: ShieldCheck },
  { path: "/admin/audit-logs", label: "Nhật ký hoạt động", icon: ScrollText },
  { path: "/admin/blog-posts", label: "Bài viết", icon: FileText },
  { path: "/admin/contacts", label: "Liên hệ", icon: Mail },
];
