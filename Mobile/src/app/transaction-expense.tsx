// Màn hình Thêm Khoản chi
import { TransactionFormScreen } from '@/components/screens/transaction-form';

export default function TransactionExpenseScreen() {
  return (
    <TransactionFormScreen
      type="EXPENSE"
      title="Thêm chi tiêu"
      subtitle="Ghi lại khoản tiền bạn vừa chi"
    />
  );
}


