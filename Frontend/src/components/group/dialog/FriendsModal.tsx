import { useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2, Search, UserMinus, UserPlus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFriendStore } from "@/stores/useFriendStore";
import { UserAvatar } from "@/components/auth/UserAvatar";

const searchSchema = z.object({
  keyword: z.string().trim().min(1, "Nhập tên, username hoặc email để tìm"),
});

export function FriendsModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const {
    friends,
    incomingRequests,
    outgoingRequests,
    searchResults,
    searching,
    submitting,
    fetchAll,
    searchUsers,
    sendRequest,
    acceptRequest,
    rejectRequest,
    cancelSentRequest,
    unfriend,
  } = useFriendStore();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof searchSchema>>({
    resolver: zodResolver(searchSchema),
    defaultValues: { keyword: "" },
  });

  useEffect(() => {
    if (open) fetchAll();
  }, [open, fetchAll]);

  const onSearch = async (values: z.infer<typeof searchSchema>) => {
    await searchUsers(values.keyword);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Bạn bè</DialogTitle>
          <DialogDescription>
            Kết bạn để thêm nhanh vào nhóm chi tiêu mà không cần gửi mã mời.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="friends" className="flex flex-col gap-3">
          <TabsList>
            <TabsTrigger value="friends">Bạn bè ({friends.length})</TabsTrigger>
            <TabsTrigger value="search">Tìm bạn</TabsTrigger>
            <TabsTrigger value="requests">
              Lời mời ({incomingRequests.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent
            value="friends"
            className="flex max-h-72 flex-col gap-2 overflow-y-auto"
          >
            {friends.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                Bạn chưa có bạn bè nào. Chuyển sang tab &ldquo;Tìm bạn&rdquo; để
                kết bạn.
              </p>
            ) : (
              friends.map((f) => (
                <div
                  key={f.userId}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2.5">
                      <UserAvatar
                        src={f.avatarUrl}
                        name={f.displayName}
                        size="sm"
                      />
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground">
                          {f.displayName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          @{f.username}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={submitting}
                    onClick={() => unfriend(f.userId)}
                  >
                    <UserMinus className="mr-1 h-3.5 w-3.5 text-destructive" />
                    Hủy kết bạn
                  </Button>
                </div>
              ))
            )}
          </TabsContent>

          <TabsContent value="search" className="flex flex-col gap-3">
            <form
              onSubmit={handleSubmit(onSearch)}
              className="flex flex-col gap-1.5"
            >
              <div className="flex gap-2">
                <Input
                  {...register("keyword")}
                  placeholder="Nhập username, email hoặc họ tên..."
                />
                <Button type="submit" disabled={searching}>
                  {searching ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {errors.keyword && (
                <p className="text-xs text-destructive">
                  {errors.keyword.message}
                </p>
              )}
            </form>

            <div className="flex max-h-60 flex-col gap-2 overflow-y-auto">
              {searchResults.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2.5">
                      <UserAvatar
                        src={u.avatarUrl}
                        name={u.displayName}
                        size="sm"
                      />
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground">
                          {u.displayName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          @{u.username}
                        </span>
                      </div>
                    </div>
                  </div>
                  {u.relationStatus === "NONE" && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={submitting}
                      onClick={() => sendRequest(u.id)}
                    >
                      <UserPlus className="mr-1 h-3.5 w-3.5" />
                      Kết bạn
                    </Button>
                  )}
                  {u.relationStatus === "PENDING_SENT" && (
                    <Badge variant="secondary">Đã gửi lời mời</Badge>
                  )}
                  {u.relationStatus === "PENDING_RECEIVED" && (
                    <Badge variant="outline">Đang chờ bạn duyệt</Badge>
                  )}
                  {u.relationStatus === "FRIENDS" && (
                    <Badge variant="secondary">Bạn bè</Badge>
                  )}
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent
            value="requests"
            className="flex max-h-72 flex-col gap-3 overflow-y-auto"
          >
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-muted-foreground">
                Lời mời nhận được
              </p>
              {incomingRequests.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Không có lời mời nào.
                </p>
              ) : (
                incomingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                  >
                    <div className="flex flex-col">
                      <span className="font-medium text-foreground">
                        {req.displayName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        @{req.username}
                      </span>
                    </div>
                    <div className="flex gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        disabled={submitting}
                        onClick={() => acceptRequest(req.id)}
                      >
                        <Check className="mr-1 h-3.5 w-3.5" />
                        Chấp nhận
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={submitting}
                        onClick={() => rejectRequest(req.id)}
                      >
                        Từ chối
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {outgoingRequests.length > 0 && (
              <div className="flex flex-col gap-2 border-t border-border pt-3">
                <p className="text-xs font-semibold text-muted-foreground">
                  Lời mời đã gửi
                </p>
                {outgoingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-foreground">
                      {req.displayName}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={submitting}
                      onClick={() => cancelSentRequest(req.id)}
                    >
                      <X className="mr-1 h-3.5 w-3.5" />
                      Hủy
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
