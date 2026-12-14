export type BlogPostStatus = "DRAFT" | "PUBLISHED";

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  summary?: string | null;
  contentMarkdown?: string | null;
  thumbnailUrl?: string | null;
  tags?: string | null;
  status: BlogPostStatus;
  publishedAt?: string | null;
  authorId?: string | null;
  authorName?: string | null;
  create_at?: string;
  update_at?: string;
}

export interface BlogPostRequest {
  title: string;
  slug?: string;
  summary?: string;
  contentMarkdown?: string;
  thumbnailUrl?: string;
  tags?: string;
  status: BlogPostStatus;
}

export interface BlogPostFilterParams {
  keyword?: string;
  status?: BlogPostStatus | "";
  page?: number;
  size?: number;
}
