import type { NotificationResponse } from '@/types/notification';

/** Dữ liệu mẫu dùng khi backend chưa có dữ liệu, giữ đúng nội dung thiết kế. */
export const THONG_BAO_MAU: NotificationResponse[] = [
  {
    id: 'mau-n1',
    title: 'Vượt hạn mức Mua sắm',
    message: 'Bạn đã chi 1.480.000 ₫ / 1.400.000 ₫ (106%) trong tháng 12.',
    type: 'BUDGET_EXCEEDED',
    isRead: false,
    createdAt: new Date(Date.now() - 10 * 60_000).toISOString(),
  },
  {
    id: 'mau-n2',
    title: 'Biến động số dư Vietcombank',
    message: '+18.500.000 ₫ (Lương tháng 12) đã được ghi nhận tự động.',
    type: 'SYSTEM',
    isRead: false,
    createdAt: new Date(new Date().setHours(9, 0, 0, 0)).toISOString(),
  },
  {
    id: 'mau-n3',
    title: 'Gợi ý từ MoniQ AI',
    message:
      'Bạn tiết kiệm tốt hơn 12% so với tháng trước. Nạp thêm vào Quỹ dự phòng nhé!',
    type: 'CHAT_MESSAGE',
    isRead: true,
    createdAt: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
  },
  {
    id: 'mau-n4',
    title: 'Quỹ dự phòng đạt 85%',
    message: 'Còn 7.500.000 ₫ nữa là hoàn thành mục tiêu 50.000.000 ₫.',
    type: 'BUDGET_WARNING',
    isRead: true,
    createdAt: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
  },
];
