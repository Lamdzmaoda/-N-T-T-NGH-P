import React from "react";
import { Search, RotateCcw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useContactAdminStore } from "@/stores/useContactAdminStore";

const STATUS_LABELS: Record<string, string> = {
  NEW: "Mới",
  READ: "Đã đọc",
  REPLIED: "Đã phản hồi",
  ARCHIVED: "Lưu trữ",
};

export const ContactFilterBar = () => {
  const { filters, setFilters, resetFilters, fetchContacts } = useContactAdminStore();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchContacts(0);
  };

  return (
    <Card>
      <CardContent className="p-3">
        <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2">
          <NativeSelect
            className="w-40"
            aria-label="Lọc theo trạng thái"
            value={filters.status || ""}
            onChange={(e) => {
              const value = e.target.value as "" | "NEW" | "READ" | "REPLIED" | "ARCHIVED";
              setFilters({ status: value, page: 0 });
              fetchContacts(0);
            }}
          >
            <NativeSelectOption value="">Mọi trạng thái</NativeSelectOption>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <NativeSelectOption key={value} value={value}>
                {label}
              </NativeSelectOption>
            ))}
          </NativeSelect>

          <div className="min-w-48 flex-1">
            <Input
              type="text"
              placeholder="Tìm tên, email, chủ đề, nội dung..."
              value={filters.keyword || ""}
              onChange={(e) => setFilters({ keyword: e.target.value })}
              className="h-8 text-xs"
            />
          </div>

          <Button type="submit" size="icon-sm" title="Tìm kiếm">
            <Search className="size-4" />
          </Button>
          <Button type="button" variant="secondary" size="icon-sm" onClick={resetFilters} title="Làm mới">
            <RotateCcw className="size-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export const contactStatusLabel = (status: string) => STATUS_LABELS[status] ?? status;
