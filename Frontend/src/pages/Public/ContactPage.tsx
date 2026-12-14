import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Send, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { contactService } from "@/services/contactService";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "sonner";

const schema = z.object({
  name: z.string().min(2, "Họ tên phải có ít nhất 2 ký tự").max(120, "Họ tên tối đa 120 ký tự"),
  email: z.string().email("Email không hợp lệ").max(150, "Email tối đa 150 ký tự"),
  subject: z.string().max(200, "Chủ đề tối đa 200 ký tự").optional(),
  message: z.string().min(10, "Nội dung phải có ít nhất 10 ký tự").max(5000, "Nội dung tối đa 5000 ký tự"),
  website: z.string().optional(), // honeypot
});

type FormValues = z.infer<typeof schema>;

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", subject: "", message: "", website: "" },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      await contactService.submit(values);
      setSent(true);
      reset({ name: "", email: "", subject: "", message: "", website: "" });
      toast.success("Đã gửi liên hệ thành công");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể gửi liên hệ"));
    }
  };

  return (
    <div className="app-page-surface min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Mail className="size-6" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-foreground">Liên hệ FinFlow</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gửi câu hỏi hoặc góp ý cho đội ngũ. Chúng tôi sẽ phản hồi qua email.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Gửi tin nhắn</CardTitle>
            <CardDescription className="text-xs">
              Các trường có dấu * là bắt buộc.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sent ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <CheckCircle2 className="size-10 text-primary" />
                <p className="text-sm font-semibold text-foreground">Cảm ơn bạn đã liên hệ!</p>
                <p className="text-xs text-muted-foreground">Tin nhắn đã được ghi nhận. Chúng tôi sẽ phản hồi sớm nhất.</p>
                <Button type="button" variant="outline" size="sm" onClick={() => setSent(false)}>
                  Gửi tin nhắn khác
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                {/* Honeypot - ẩn với người dùng thật */}
                <div className="absolute -left-[9999px] top-auto h-0 w-0 overflow-hidden" aria-hidden="true">
                  <label htmlFor="website">Website</label>
                  <input id="website" tabIndex={-1} autoComplete="off" {...register("website")} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-foreground">
                      Họ tên <span className="text-destructive">*</span>
                    </label>
                    <Input {...register("name")} placeholder="Nguyễn Văn A" className="h-9 text-sm" />
                    {errors.name && <span className="text-[11px] text-destructive">{errors.name.message}</span>}
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-foreground">
                      Email <span className="text-destructive">*</span>
                    </label>
                    <Input {...register("email")} type="email" placeholder="ban@email.com" className="h-9 text-sm" />
                    {errors.email && <span className="text-[11px] text-destructive">{errors.email.message}</span>}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-foreground">Chủ đề</label>
                  <Input {...register("subject")} placeholder="Bạn cần hỗ trợ về vấn đề gì?" className="h-9 text-sm" />
                  {errors.subject && <span className="text-[11px] text-destructive">{errors.subject.message}</span>}
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-foreground">
                    Nội dung <span className="text-destructive">*</span>
                  </label>
                  <textarea
                    {...register("message")}
                    rows={6}
                    placeholder="Mô tả chi tiết..."
                    className="w-full resize-y border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
                  />
                  {errors.message && <span className="text-[11px] text-destructive">{errors.message.message}</span>}
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={isSubmitting}>
                    <Send className="size-4" />
                    {isSubmitting ? "Đang gửi..." : "Gửi liên hệ"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
