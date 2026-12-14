import React from "react";
import { Search, RotateCcw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { useAuditLogStore } from "@/stores/useAuditLogStore";
import {
  AUDIT_ACTION_LABELS,
  AUDIT_ACTION_OPTIONS,
  auditActionLabel,
} from "@/lib/auditLabels";

export const AuditLogFilterBar = () => {
  const { filters, filterOptions, setFilters, resetFilters, fetchLogs } =
    useAuditLogStore();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLogs(0);
  };

  const actionChoices =
    filterOptions.actions.length > 0
      ? filterOptions.actions
      : AUDIT_ACTION_OPTIONS;

  const targetTypeChoices =
    filterOptions.targetTypes.length > 0
      ? filterOptions.targetTypes
      : ["USER", "ROLE", "PERMISSION"];

  const targetTypeLabels: Record<string, string> = {
    USER: "Người dùng",
    ROLE: "Vai trò",
    PERMISSION: "Quyền",
  };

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

          {/* Hành động */}
          <NativeSelect
            className="w-44"
            aria-label="Lọc theo hành động"
            value={filters.action || ""}
            onChange={(e) => {
              setFilters({ action: e.target.value, page: 0 });
              fetchLogs(0);
            }}
          >
            <NativeSelectOption value="">Mọi hành động</NativeSelectOption>
            {actionChoices.map((action) => (
              <NativeSelectOption key={action} value={action}>
                {AUDIT_ACTION_LABELS[action] ?? auditActionLabel(action)}
              </NativeSelectOption>
            ))}
          </NativeSelect>

          {/* Loại đối tượng */}
          <NativeSelect
            className="w-36"
            aria-label="Lọc theo đối tượng"
            value={filters.targetType || ""}
            onChange={(e) => {
              setFilters({ targetType: e.target.value, page: 0 });
              fetchLogs(0);
            }}
          >
            <NativeSelectOption value="">Mọi đối tượng</NativeSelectOption>
            {targetTypeChoices.map((targetType) => (
              <NativeSelectOption key={targetType} value={targetType}>
                {targetTypeLabels[targetType] ?? targetType}
              </NativeSelectOption>
            ))}
          </NativeSelect>

          {/* Từ khoá */}
          <div className="min-w-48 flex-1">
            <Input
              type="text"
              placeholder="Tìm người thực hiện, đối tượng, chi tiết..."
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
        </form>
      </CardContent>
    </Card>
  );
};
