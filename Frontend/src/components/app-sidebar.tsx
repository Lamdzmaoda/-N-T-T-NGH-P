"use client";

import * as React from "react";

import { Link, useLocation } from "react-router"; // hoặc "react-router-dom"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import {
  House, // Tổng quan
  Wallet, // Ví của tôi
  ArrowLeftRight, // Giao dịch
  LayoutGrid, // Danh mục
  Target, // Ngân sách
  PiggyBank, // Tiết kiệm & Sổ nợ
  BarChart3, // Báo cáo
  Sparkles,
  ArrowRight, // Trợ lý PFT AI
  MessageSquare,
} from "lucide-react";
import SidebarBrand from "./sidebar/sidebarBrand";
import SidebarMainMenu from "./sidebar/sidebarMainMenu";
import SidebarProjectMenu from "./sidebar/sidebarProjectMenu";


export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const location = useLocation(); // Lấy đường dẫn URL hiện tại (VD: "/", "/wallets",...)
  return (
    <Sidebar
      collapsible="icon"
      {...props}
      className="border-r border-border  bg-card"
    >
      {/* 1. Header: Logo PFT */}
      <SidebarBrand/>
      {/* 2. Menu Content */}
      <SidebarContent className="px-2 py-3 space-y-4">
        {/* Nhóm 1: KHÔNG GIAN CỦA BẠN */}
        <SidebarMainMenu/>

        {/* Nhóm 2: KẾ HOẠCH & PHÂN TÍCH */}
        <SidebarProjectMenu/>
      </SidebarContent>
      {/* 3. Footer: Liên hệ & góp ý */}
      <SidebarFooter className="border-t border-border p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              render={<Link to="/contact" aria-label="Liên hệ & góp ý" />}
              tooltip="Liên hệ & góp ý"
              isActive={location.pathname === "/contact"}
              className={
                location.pathname === "/contact"
                  ? "bg-primary/10 font-semibold text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              <span>Liên hệ &amp; góp ý</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
