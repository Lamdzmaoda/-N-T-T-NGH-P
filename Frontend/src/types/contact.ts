export type ContactStatus = "NEW" | "READ" | "REPLIED" | "ARCHIVED";

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject?: string | null;
  message: string;
  status: ContactStatus;
  adminNote?: string | null;
  handledBy?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  create_at?: string;
  update_at?: string;
}

export interface ContactFilterParams {
  keyword?: string;
  status?: ContactStatus | "";
  page?: number;
  size?: number;
}

export interface ContactUpdateRequest {
  status?: ContactStatus;
  adminNote?: string;
}

export interface ContactSubmitRequest {
  name: string;
  email: string;
  subject?: string;
  message: string;
  website?: string; // honeypot
}
