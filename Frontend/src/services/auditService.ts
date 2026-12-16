import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  AuditFilterOptions,
  AuditFilterParams,
  AuditLogItem,
} from "@/types/audit";
import type { PageResponse } from "@/types/User";

const buildQuery = (params: AuditFilterParams) => {
  const query = new URLSearchParams();
  if (params.keyword) query.append("keyword", params.keyword);
  if (params.action) query.append("action", params.action);
  if (params.targetType) query.append("targetType", params.targetType);
  if (params.startDate) query.append("startDate", params.startDate);
  if (params.endDate) query.append("endDate", params.endDate);
  if (params.page !== undefined) query.append("page", String(params.page));
  if (params.size !== undefined) query.append("size", String(params.size));
  const qs = query.toString();
  return qs ? `?${qs}` : "";
};

export const auditService = {
  getLogs: async (
    params: AuditFilterParams,
  ): Promise<PageResponse<AuditLogItem>> => {
    const res = await api.get<ApiResponse<PageResponse<AuditLogItem>>>(
      `/admin/audit-logs${buildQuery(params)}`,
    );
    return res.data.result!;
  },

  getLog: async (auditLogId: string): Promise<AuditLogItem> => {
    const res = await api.get<ApiResponse<AuditLogItem>>(
      `/admin/audit-logs/${auditLogId}`,
    );
    return res.data.result!;
  },

  getFilterOptions: async (): Promise<AuditFilterOptions> => {
    const res = await api.get<ApiResponse<AuditFilterOptions>>(
      "/admin/audit-logs/filters",
    );
    return res.data.result!;
  },
};
