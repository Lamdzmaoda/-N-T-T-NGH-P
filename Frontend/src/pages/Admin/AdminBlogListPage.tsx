import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import type { BlogPost } from "@/types/blog";
import { useBlogAdminStore } from "@/stores/useBlogAdminStore";
import { BlogFilterBar } from "@/components/admin/blog/BlogFilterBar";
import { BlogPostTable } from "@/components/admin/blog/BlogPostTable";
import BlogPostFormDialog from "@/components/admin/blog/BlogPostFormDialog";

const AdminBlogListPage = () => {
  const { fetchPosts } = useBlogAdminStore();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BlogPost | null>(null);

  useEffect(() => {
    fetchPosts(0);
  }, [fetchPosts]);

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="flex shrink-0 items-start justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-foreground">
            <FileText className="size-6 text-primary" />
            Bài viết
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Quản lý nội dung blog (Markdown). Xuất bản để hiển thị ở trang công khai.
          </p>
        </div>
      </div>

      <div className="shrink-0">
        <BlogFilterBar
          onCreate={() => {
            setEditing(null);
            setOpen(true);
          }}
        />
      </div>

      <BlogPostTable
        onEdit={(post) => {
          setEditing(post);
          setOpen(true);
        }}
      />

      <BlogPostFormDialog open={open} onOpenChange={setOpen} post={editing} />
    </div>
  );
};

export default AdminBlogListPage;
