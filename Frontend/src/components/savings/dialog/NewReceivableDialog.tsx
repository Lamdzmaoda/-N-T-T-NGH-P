import { Input } from "@/components/ui/input";
import { FieldGroup } from "@/components/ui/field";
import { ActionDialog, Field } from "../shared";

export default function NewReceivableDialog({ close }: { close: () => void }) {
  return (
    <ActionDialog title="Thêm khoản cho vay" description="Ghi lại khoản tiền người khác cần trả bạn."
      onSubmit={async () => {}} onClose={close} pending={false} blocked action="Thêm khoản cho vay">
      <Field label="Tên khoản cho vay">
        {(props) => <Input {...props} placeholder="Ví dụ: Cho bạn An vay" maxLength={120} />}
      </Field>
      <Field label="Người vay">
        {(props) => <Input {...props} placeholder="Tên người vay" maxLength={100} />}
      </Field>
      <FieldGroup className="grid gap-4 sm:grid-cols-2">
        <Field label="Số tiền cho vay (₫)">
          {(props) => <Input {...props} type="number" min="0" placeholder="0" />}
        </Field>
        <Field label="Hạn trả (tùy chọn)">
          {(props) => <Input {...props} type="date" />}
        </Field>
      </FieldGroup>
      <Field label="Ghi chú (tùy chọn)">
        {(props) => <Input {...props} placeholder="Thêm ghi chú" />}
      </Field>
      <p className="text-sm text-muted-foreground">Chức năng lưu khoản cho vay sẽ được bổ sung sau.</p>
    </ActionDialog>
  );
}
