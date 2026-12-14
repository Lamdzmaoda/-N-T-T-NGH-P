import React from "react";
import { Search, RotateCcw, Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { useAdminUserStore } from "@/stores/useAdminUserStore";

interface UserFilterBarProps {
  onOpenAdd: () => void;
}

export const UserFilterBar = ({ onOpenAdd }: UserFilterBarProps) => {
  const { filters, roleOptions, setFilters, resetFilters, fetchUsers } =
    useAdminUserStore();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchUsers(0);
  };

  const roleChoices =
    roleOptions.length > 0
      ? roleOptions
      : [{ name: "USER" }, { name: "ADMIN" }];

  return (
    <Card>
      <CardContent className="p-3">
        <form
          onSubmit={handleSearch}
          className="flex flex-wrap items-center gap-2"
        >
          {/* Khoảng ngày */}
          <Input
            type="date"
            value={filters.startDate || ""}
            onChange={(e) => setFilters({ startDate: e.target.value })}
            className="h-8 w-34 text-xs"
            aria-label="Từ ngày"
          />
          <Input
            type="date"
            value={filters.endDate || ""}
            onChange={(e) => setFilters({ endDate: e.target.value })}
            className="h-8 w-34 text-xs"
            aria-label="Đến ngày"
          />

          {/* Vai trò */}
          <NativeSelect
            className="w-36"
            aria-label="Lọc theo vai trò"
            value={filters.role || ""}
            onChange={(e) => {
              setFilters({ role: e.target.value, page: 0 });
              fetchUsers(0);
            }}
          >
            <NativeSelectOption value="">Tất cả vai trò</NativeSelectOption>
            {roleChoices.map((role) => (
              <NativeSelectOption key={role.name} value={role.name}>
                {role.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>

          {/* Trạng thái tài khoản */}
          <NativeSelect
            className="w-36"
            aria-label="Lọc theo trạng thái"
            value={
              filters.status === undefined ? "" : String(filters.status)
            }
            onChange={(e) => {
              const value = e.target.value;
              setFilters({
                status: value === "" ? undefined : value === "true",
                page: 0,
              });
              fetchUsers(0);
            }}
          >
            <NativeSelectOption value="">Mọi trạng thái</NativeSelectOption>
            <NativeSelectOption value="true">Đang hoạt động</NativeSelectOption>
            <NativeSelectOption value="false">Đã khóa</NativeSelectOption>
          </NativeSelect>

          {/* Xác thực email */}
          <NativeSelect
            className="w-40"
            aria-label="Lọc theo xác thực email"
            value={
              filters.emailVerified === undefined
                ? ""
                : String(filters.emailVerified)
            }
            onChange={(e) => {
              const value = e.target.value;
              setFilters({
                emailVerified: value === "" ? undefined : value === "true",
                page: 0,
              });
              fetchUsers(0);
            }}
          >
            <NativeSelectOption value="">Mọi xác thực email</NativeSelectOption>
            <NativeSelectOption value="true">Đã xác thực</NativeSelectOption>
            <NativeSelectOption value="false">Chưa xác thực</NativeSelectOption>
          </NativeSelect>

          {/* Từ khoá */}
          <div className="min-w-48 flex-1">
            <Input
              type="text"
              placeholder="Tìm Email, Họ tên, Username, SĐT..."
              value={filters.keyword || ""}
              onChange={(e) => setFilters({ keyword: e.target.value })}
              className="h-8 text-xs"
            />
          </div>

          <Button type="submit" size="icon-sm" title="Tìm kiếm">
            <Search className="size-4" />
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon-sm"
            onClick={resetFilters}
            title="Làm mới bộ lọc"
          >
            <RotateCcw className="size-4" />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            onClick={onOpenAdd}
            className="ml-auto"
            title="Thêm tài khoản mới"
          >
            <Plus className="size-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};