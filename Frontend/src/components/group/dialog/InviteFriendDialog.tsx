import { useEffect, useState } from "react";
import { Check, UserPlus } from "lucide-react";
import { UserAvatar } from "@/components/auth/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useFriendStore } from "@/stores/useFriendStore";

export function InviteFriendDialog({
  open,
  onOpenChange,
  submitting,
  memberUserIds,
  invitedUserIds = [],
  onInvite,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  memberUserIds: string[];
  invitedUserIds?: string[];
  onInvite: (friendUserId: string) => Promise<boolean>;
}) {
  const { friends, fetchAll } = useFriendStore();
  const [invitedIds, setInvitedIds] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      fetchAll();
      setInvitedIds([]);
    }
  }, [open, fetchAll]);

  const handlePick = async (friendUserId: string) => {
    const ok = await onInvite(friendUserId);
    if (ok) {
      setInvitedIds((prev) => (prev.includes(friendUserId) ? prev : [...prev, friendUserId]));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Mời bạn bè vào nhóm</DialogTitle>
          <DialogDescription>
            Gửi lời mời để bạn bè xác nhận trước khi chính thức tham gia nhóm.
          </DialogDescription>
        </DialogHeader>
        <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
          {friends.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Bạn chưa có bạn bè nào. Hãy bấm &ldquo;Bạn bè&rdquo; ở đầu trang để kết bạn trước.
            </p>
          ) : (
            friends.map((f) => {
              const alreadyInGroup = memberUserIds.includes(f.userId);
              const alreadyInvited =
                invitedUserIds.includes(f.userId) || invitedIds.includes(f.userId);

              return (
                <div
                  key={f.userId}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <UserAvatar src={f.avatarUrl} name={f.displayName} size="sm" />
                    <div className="flex flex-col">
                      <span className="font-medium text-foreground">{f.displayName}</span>
                      <span className="text-xs text-muted-foreground">@{f.username}</span>
                    </div>
                  </div>
                  {alreadyInGroup ? (
                    <Badge variant="secondary">Đã trong nhóm</Badge>
                  ) : alreadyInvited ? (
                    <Badge variant="outline">
                      <Check className="mr-1 h-3 w-3" />
                      Đã gửi lời mời
                    </Badge>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      disabled={submitting}
                      onClick={() => handlePick(f.userId)}
                    >
                      <UserPlus className="mr-1 h-3.5 w-3.5" />
                      Mời vào nhóm
                    </Button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}