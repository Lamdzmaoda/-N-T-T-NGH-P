import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { ArrowLeft, MessageSquare } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Link, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { blogService } from "@/services/blogService";
import { useAuthStore } from "@/stores/useAuthStore";
import type { PublishedBlogPost } from "@/types/blog";

type ArticleState =
  | { status: "loading" }
  | { status: "ready"; post: PublishedBlogPost }
  | { status: "missing" | "error" };

function BlogArticle({ id }: { id: string }) {
  const [article, setArticle] = useState<ArticleState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    blogService.getPublishedPost(id, controller.signal)
      .then((post) => {
        if (!controller.signal.aborted) setArticle({ status: "ready", post });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const missing = isAxiosError(error) && error.response?.status === 404;
        setArticle({ status: missing ? "missing" : "error" });
      });
    return () => controller.abort();
  }, [id, attempt]);

  if (article.status === "loading") {
    return <p role="status" className="py-12 text-center text-muted-foreground">Đang tải bài viết…</p>;
  }
  if (article.status === "missing") {
    return <h1 className="py-12 text-center text-lg font-semibold">Bài viết không còn khả dụng.</h1>;
  }
  if (article.status !== "ready") {
    return (
      <div className="flex flex-col items-center gap-3 py-12">
        <h1 className="text-lg font-semibold">Chưa tải được bài viết</h1>
        <Button variant="outline" onClick={() => {
          setArticle({ status: "loading" });
          setAttempt((value) => value + 1);
        }}>
          Thử lại
        </Button>
      </div>
    );
  }

  const { post } = article;
  return (
    <article className="overflow-hidden rounded-xl border border-border bg-card">
      {post.thumbnailUrl && <img src={post.thumbnailUrl} alt="" className="max-h-80 w-full object-cover" />}
      <div className="px-4 py-6 sm:px-8 sm:py-8">
        <header className="mb-6 space-y-3">
          <h1 className="text-2xl font-bold tracking-tight wrap-anywhere sm:text-4xl">{post.title}</h1>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {post.authorName && <span>{post.authorName}</span>}
            {post.publishedAt && (
              <time dateTime={post.publishedAt}>
                {new Date(post.publishedAt).toLocaleDateString("vi-VN")}
              </time>
            )}
          </div>
          {post.summary && <p className="text-muted-foreground wrap-anywhere">{post.summary}</p>}
        </header>
        <div className="ai-markdown space-y-3 leading-relaxed [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-lg [&_h3]:font-semibold [&_img]:max-w-full">
          <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
            {post.contentMarkdown ?? ""}
          </ReactMarkdown>
        </div>
      </div>
    </article>
  );
}

export default function BlogPostPage() {
  const { postId } = useParams();
  const user = useAuthStore((state) => state.user);

  return (
    <main className="app-page-surface min-h-dvh px-4 py-5 text-foreground sm:py-8">
      <div className="mx-auto max-w-3xl space-y-4">
        <nav aria-label="Điều hướng bài viết" className="flex flex-wrap items-center justify-between gap-3">
          <Link to={user ? "/" : "/signin"} className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
            <ArrowLeft aria-hidden="true" className="size-4" /> {user ? "Về tổng quan" : "Đăng nhập"}
          </Link>
          <Link to="/contact" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
            <MessageSquare aria-hidden="true" className="size-4" /> Liên hệ &amp; góp ý
          </Link>
        </nav>
        {postId && <BlogArticle key={postId} id={postId} />}
      </div>
    </main>
  );
}
