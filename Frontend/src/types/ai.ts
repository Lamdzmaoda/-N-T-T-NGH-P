export interface TransactionDraftDto {
  type: "EXPENSE" | "INCOME";
  amount: number;
  walletId?: string;
  walletName?: string;
  categoryId?: string;
  categoryName?: string;
  note?: string;
  transactionDate?: string;
  sufficientBalance?: boolean;
  warningMessage?: string;
}

export interface AiSessionItem {
  id: string;
  title: string;
  lastMessageAt?: string;
  createdAt?: string;
}

export interface AiChatResponse {
  sessionId?: string;
  sessionTitle?: string;
  reply?: string;
  draft?: TransactionDraftDto;
  drafts?: TransactionDraftDto[];
  timestamp?: string;
  truncated?: boolean;
}

export interface AiMessageItem {
  id?: string;
  role: "user" | "assistant";
  content: string;
  imageUrl?: string;
  draft?: TransactionDraftDto;
  drafts?: TransactionDraftDto[];
  isStreaming?: boolean;
  truncated?: boolean;
  interrupted?: boolean;
}

export interface AiQuotaResponse {
  usageDate: string;
  dailyChatLimit: number;
  dailyChatUsed: number;
  dailyChatRemaining: number;
  dailyScanLimit: number;
  dailyScanUsed: number;
  dailyScanRemaining: number;
  dailyTokenUsagePercent?: number;
  resetsAt?: string;
}

export interface ReceiptItemDto {
  name: string;
  amount: number;
  suggestedCategoryId?: string;
  suggestedCategoryName?: string;
}

export interface ReceiptScanResponse {
  isFinancialDocument?: boolean;
  nonReceiptReason?: string;
  amount: number;
  merchantName?: string;
  note?: string;
  suggestedCategoryId?: string;
  suggestedCategoryName?: string;
  transactionDate?: string;
  sessionId?: string;
  sessionTitle?: string;
  items?: ReceiptItemDto[];
}
