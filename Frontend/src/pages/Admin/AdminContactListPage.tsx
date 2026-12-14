import { useEffect, useState } from "react";
import { Mail } from "lucide-react";
import type { ContactMessage } from "@/types/contact";
import { useContactAdminStore } from "@/stores/useContactAdminStore";
import { ContactFilterBar } from "@/components/admin/contact/ContactFilterBar";
import { ContactTable } from "@/components/admin/contact/ContactTable";
import ContactDetailDialog from "@/components/admin/contact/ContactDetailDialog";

const AdminContactListPage = () => {
  const { fetchContacts } = useContactAdminStore();
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetchContacts(0);
  }, [fetchContacts]);

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="shrink-0">
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-foreground">
          <Mail className="size-6 text-primary" />
          Liên hệ
        </h1>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Tin nhắn người dùng gửi từ form liên hệ. Cập nhật trạng thái và ghi chú xử lý.
        </p>
      </div>

      <div className="shrink-0">
        <ContactFilterBar />
      </div>

      <ContactTable
        onView={(item) => {
          setSelected(item);
          setOpen(true);
        }}
      />

      <ContactDetailDialog contact={selected} open={open} onOpenChange={setOpen} />
    </div>
  );
};

export default AdminContactListPage;
