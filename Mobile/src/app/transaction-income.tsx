// Màn hình Thêm Khoản thu
import { TransactionFormScreen } from '@/components/screens/transaction-form';

export default function TransactionIncomeScreen() {
  return (
    <TransactionFormScreen
      type="INCOME"
      title="Thêm thu nhập"
      subtitle="Ghi nhận tiền lương, thưởng hoặc khoản thu khác"
    />
  );
}
