// Màn hình Chuyển tiền giữa các ví
import { TransactionFormScreen } from '@/components/screens/transaction-form';

export default function TransactionTransferScreen() {
  return (
    <TransactionFormScreen
      type="TRANSFER"
      title="Chuyển khoản"
      subtitle="Chuyển tiền giữa các ví của bạn"
    />
  );
}
