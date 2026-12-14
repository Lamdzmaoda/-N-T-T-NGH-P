export interface AuditLogItem {
  id: string;
  actorId?: string | null;
  actorUsername?: string | null;
  actorEmail?: string | null;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  targetLabel?: string | null;
  detail?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  create_at?: string;
}

export interface AuditFilterParams {
  keyword?: string;
  action?: string;
  targetType?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  size?: number;
}

export interface AuditFilterOptions {
  actions: string[];
  targetTypes: string[];
}
