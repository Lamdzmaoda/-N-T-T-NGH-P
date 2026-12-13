import {
  Car,
  Coffee,
  Landmark,
  ShoppingBag,
  UtensilsCrossed,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';

import type { Tone } from '@/theme/tokens';

export type CategoryVisual = { icon: LucideIcon; tone: Tone };

/** Đoán icon + màu theo tên danh mục (fallback khi API không trả icon). */
export function categoryVisual(name?: string): CategoryVisual {
  const value = (name ?? '').toLowerCase();

  if (value.includes('cà phê') || value.includes('cafe') || value.includes('coffee')) {
    return { icon: Coffee, tone: 'warning' };
  }
  if (value.includes('ăn') || value.includes('uống') || value.includes('thực phẩm')) {
    return { icon: UtensilsCrossed, tone: 'primary' };
  }
  if (value.includes('di chuyển') || value.includes('grab') || value.includes('xe')) {
    return { icon: Car, tone: 'success' };
  }
  if (value.includes('mua') || value.includes('sắm')) {
    return { icon: ShoppingBag, tone: 'purple' };
  }
  if (value.includes('hoá đơn') || value.includes('hóa đơn') || value.includes('điện')) {
    return { icon: Zap, tone: 'danger' };
  }
  if (value.includes('lương') || value.includes('thu nhập') || value.includes('thu')) {
    return { icon: Landmark, tone: 'success' };
  }
  return { icon: Wallet, tone: 'primary' };
}
