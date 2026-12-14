import React from "react";
import { Search, RotateCcw, Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useBlogAdminStore } from "@/stores/useBlogAdminStore";

interface Props {
  onCreate: () => void;
}

export const BlogFilterBar = ({ onCreate }: Props) => {
  const { filters, setFilters, resetFilters, fetchPosts } = useBlogAdminStore();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPosts(0);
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
              const value = e.target.value as "" | "DRAFT" | "PUBLISHED";
              setFilters({ status: value, page: 0 });
              fetchPosts(0);
            }}
          >
            <NativeSelectOption value="">Mọi trạng thái</NativeSelectOption>
            <NativeSelectOption value="DRAFT">Bản nháp</NativeSelectOption>
            <NativeSelectOption value="PUBLISHED">Đã xuất bản</NativeSelectOption>
          </NativeSelect>

          <div className="min-w-48 flex-1">
            <Input
              type="text"
              placeholder="Tìm tiêu đề, slug, tags..."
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
          <Button type="button" size="sm" onClick={onCreate} className="ml-auto">
            <Plus className="size-3.5" />
            Bài viết mới
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
