import { useEffect, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { useBlogAdminStore } from "@/stores/useBlogAdminStore";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "sonner";
import type { BlogPost } from "@/types/blog";

const schema = z.object({
  title: z.string().min(3, "Tiêu đề phải có ít nhất 3 ký tự").max(200, "Tiêu đề tối đa 200 ký tự"),
  slug: z
    .string()
    .max(220, "Slug tối đa 220 ký tự")
    .regex(/^$|^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug chỉ gồm chữ thường, số và dấu gạch ngang")
    .optional(),
  summary: z.string().max(500, "Tóm tắt tối đa 500 ký tự").optional(),
  thumbnailUrl: z.string().max(500, "Link ảnh tối đa 500 ký tự").optional(),
  tags: z.string().max(500, "Tags tối đa 500 ký tự").optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  contentMarkdown: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  post?: BlogPost | null;
}

function renderMarkdownPreview(md: string): string {
  // Preview nhẹ phía client (không phụ thuộc lib). Render đúng các case cơ bản.
  const escaped = md
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped
    .replace(/^### (.*)$/gm, '<h3 class="text-sm font-bold mt-3 mb-1">$1</h3>')
    .replace(/^## (.*)$/gm, '<h2 class="text-base font-bold mt-3 mb-1">$1</h2>')
    .replace(/^# (.*)$/gm, '<h1 class="text-lg font-bold mt-3 mb-1">$1</h1>')
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, '<code class="bg-muted px-1 text-[11px]">$1</code>')
    .replace(/^- (.*)$/gm, '<li class="ml-4 list-disc">$1</li>')
    .replace(/\n\n/g, '<br/><br/>')
    .replace(/\n/g, "<br/>");
}

const BlogPostFormDialog = ({ open, onOpenChange, post }: Props) => {
  const { createPost, updatePost, submitting } = useBlogAdminStore();
  const [tab, setTab] = useState<"write" | "preview">("write");
  const isEdit = Boolean(post);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      slug: "",
      summary: "",
      thumbnailUrl: "",
      tags: "",
      status: "DRAFT",
      contentMarkdown: "",
    },
  });

  const content = watch("contentMarkdown") || "";

  useEffect(() => {
    if (!open) return;
    setTab("write");
    reset({
      title: post?.title ?? "",
      slug: post?.slug ?? "",
      summary: post?.summary ?? "",
      thumbnailUrl: post?.thumbnailUrl ?? "",
      tags: post?.tags ?? "",
      status: post?.status ?? "DRAFT",
      contentMarkdown: post?.contentMarkdown ?? "",
    });
  }, [open, post, reset]);

  const onSubmit = async (values: FormValues) => {
    const payload = {
      title: values.title.trim(),
      slug: values.slug?.trim() || undefined,
      summary: values.summary?.trim() || undefined,
      thumbnailUrl: values.thumbnailUrl?.trim() || undefined,
      tags: values.tags?.trim() || undefined,
      status: values.status,
      contentMarkdown: values.contentMarkdown || "",
    };
    try {
      if (isEdit && post) {
        await updatePost(post.id, payload);
        toast.success("Đã cập nhật bài viết");
      } else {
        await createPost(payload);
        toast.success("Đã tạo bài viết");
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể lưu bài viết"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">
            {isEdit ? "Chỉnh sửa bài viết" : "Tạo bài viết mới"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Nội dung dùng Markdown. Tags phân tách bằng dấu phẩy.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3 py-1 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1 sm:col-span-2">
              <label className="font-semibold text-foreground">
                Tiêu đề <span className="text-destructive">*</span>
              </label>
              <Input {...register("title")} placeholder="Tiêu đề bài viết" className="h-8 text-xs" />
              {errors.title && <span className="text-[11px] text-destructive">{errors.title.message}</span>}
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-semibold text-foreground">Slug (tự sinh nếu bỏ trống)</label>
              <Input {...register("slug")} placeholder="vd: cach-lap-ngan-sach" className="h-8 text-xs" />
              {errors.slug && <span className="text-[11px] text-destructive">{errors.slug.message}</span>}
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-semibold text-foreground">Trạng thái</label>
              <NativeSelect {...register("status")} className="h-8 text-xs">
                <NativeSelectOption value="DRAFT">Bản nháp</NativeSelectOption>
                <NativeSelectOption value="PUBLISHED">Xuất bản</NativeSelectOption>
              </NativeSelect>
            </div>

            <div className="flex flex-col gap-1 sm:col-span-2">
              <label className="font-semibold text-foreground">Tóm tắt</label>
              <Input {...register("summary")} placeholder="Mô tả ngắn..." className="h-8 text-xs" />
              {errors.summary && <span className="text-[11px] text-destructive">{errors.summary.message}</span>}
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-semibold text-foreground">Thumbnail URL</label>
              <Input {...register("thumbnailUrl")} placeholder="https://..." className="h-8 text-xs" />
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-semibold text-foreground">Tags (phẩy)</label>
              <Input {...register("tags")} placeholder="tiết kiệm, ngân sách" className="h-8 text-xs" />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <label className="font-semibold text-foreground">Nội dung (Markdown)</label>
              <div className="flex items-center gap-1">
                <Button type="button" size="sm" variant={tab === "write" ? "default" : "outline"} onClick={() => setTab("write")}>
                  Viết
                </Button>
                <Button type="button" size="sm" variant={tab === "preview" ? "default" : "outline"} onClick={() => setTab("preview")}>
                  Preview
                </Button>
                <Badge variant="secondary" className="ml-1 text-[10px]">{content.length} ký tự</Badge>
              </div>
            </div>

            {tab === "write" ? (
              <textarea
                {...register("contentMarkdown")}
                placeholder={"# Tiêu đề\n\nNội dung bài viết..."}
                className="min-h-56 w-full resize-y border border-input bg-background px-3 py-2 font-mono text-xs text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
              />
            ) : (
              <div
                className="min-h-56 overflow-auto border border-border bg-muted/20 p-3 text-xs text-foreground"
                dangerouslySetInnerHTML={{ __html: renderMarkdownPreview(content) || '<span class="text-muted-foreground">Chưa có nội dung</span>' }}
              />
            )}
          </div>

          <DialogFooter className="mt-1">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={submitting}>
              Hủy
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Tạo bài viết"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default BlogPostFormDialog;
