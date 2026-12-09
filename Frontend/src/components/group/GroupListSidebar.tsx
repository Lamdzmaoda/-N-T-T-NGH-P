import { Plus, UserPlus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ExpenseGroup } from "@/types/group";

interface GroupListSidebarProps {
  groups: ExpenseGroup[];
  selectedGroupId?: string;
  loading: boolean;
  onSelect: (groupId: string) => void;
  onOpenCreate: () => void;
  onOpenJoin: () => void;
}

export default function GroupListSidebar({
  groups,
  selectedGroupId,
  loading,
  onSelect,
  onOpenCreate,
  onOpenJoin,
}: GroupListSidebarProps) {
  return (
    <aside className="flex min-h-0 flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-xs lg:col-span-4">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-card-foreground">Nhóm của tôi</h2>
        </div>
        <div className="flex items-center gap-1.5">
          <Button type="button" variant="outline" size="sm" onClick={onOpenJoin}>
            <UserPlus className="mr-1 h-3.5 w-3.5" />
            Vào nhóm
          </Button>
          <Button type="button" size="sm" onClick={onOpenCreate}>
            <Plus className="mr-1 h-3.5 w-3.5" />
            Tạo nhóm
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-14 w-full rounded-lg" />
          </div>
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center">
            <p className="text-sm font-medium text-foreground">Bạn chưa tham gia nhóm nào</p>
            <p className="text-xs text-muted-foreground">
              Tạo nhóm mới hoặc dán mã mời từ bạn bè để bắt đầu chia tiền.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {groups.map((group) => {
              const active = group.id === selectedGroupId;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => onSelect(group.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors",
                    active
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-background text-foreground hover:bg-accent"
                  )}
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium">{group.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      Chủ nhóm: {group.ownerDisplayName}
                    </span>
                  </div>
                  {group.owner && <Badge variant="secondary">Chủ nhóm</Badge>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}