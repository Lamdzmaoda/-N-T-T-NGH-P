import { categories as familyCategories } from "@/types/family";
import { CategoryOptions, familySelectStyle, privacy, useFamilies } from "./FamilySharing";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Label } from "@/components/ui/label";
import { LoadMessage } from "@/components/savings/shared";
import { useTransactionWallets } from "@/hooks/useTransactionWallets";
import { useTransactionStore } from "@/stores/useTransactionStore";
import { useCategoryStore } from "@/stores/useCategoryStore";
import { transactionService } from "@/services/transactionService";
import { aiService } from "@/services/aiService";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "sonner";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ImagePlus,
  Loader2,
  ScanLine,
  Sparkles,
  Trash2,
} from "lucide-react";

type TabType = "EXPENSE" | "INCOME" | "TRANSFER";

const addTransactionSchema = z
  .object({
    tabType: z.enum(["EXPENSE", "INCOME", "TRANSFER"]),
    amount: z
      .number({ message: "Vui lòng nhập số tiền hợp lệ" })
      .gt(0, "Số tiền phải lớn hơn 0"),
    walletId: z.string(),
    destinationWalletId: z.string(),
    categoryId: z.string(),
    transactionDate: z.string().min(1, "Vui lòng chọn thời gian"),
    note: z.string().max(255, "Ghi chú tối đa 255 ký tự"),
    imageUrl: z.string(),
    familyId: z.string(),
    familyCategory: z.union([z.literal(""), z.enum(familyCategories)]),
  })
  .superRefine((data, ctx) => {
    if (data.tabType === "EXPENSE" && data.familyId && !data.familyCategory)
      ctx.addIssue({ code: "custom", path: ["familyCategory"], message: "Chọn danh mục chung" });
    if (!data.walletId) {
      ctx.addIssue({
        code: "custom",
        path: ["walletId"],
        message: "Vui lòng chọn ví",
      });
    }
    if (data.tabType === "TRANSFER") {
      if (!data.destinationWalletId) {
        ctx.addIssue({
          code: "custom",
          path: ["destinationWalletId"],
          message: "Vui lòng chọn ví nhận",
        });
      }
      if (data.walletId && data.walletId === data.destinationWalletId) {
        ctx.addIssue({
          code: "custom",
          path: ["destinationWalletId"],
          message: "Ví chuyển và ví nhận không được trùng nhau",
        });
      }
    } else if (!data.categoryId) {
      ctx.addIssue({
        code: "custom",
        path: ["categoryId"],
        message: "Vui lòng chọn danh mục",
      });
    }
  });

type AddTransactionFormValues = z.infer<typeof addTransactionSchema>;

interface AddTransactionModalProps {
  open: boolean;
  initialDate?: string;
  onOpenChange: (open: boolean) => void;
}

const getLocalDatetimeString = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
};

const AddTransactionModal = ({ open, onOpenChange, initialDate }: AddTransactionModalProps) => {
  const { result: walletResult, refresh: refreshWallets } = useTransactionWallets(open);
  const wallets = walletResult?.data;
  const { categories, fetchAllCategories } = useCategoryStore();
  const { createTransaction, transferMoney, submitting } = useTransactionStore();
  const families = useFamilies(open);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const aiReceiptInputRef = useRef<HTMLInputElement>(null);
  const savingRef = useRef(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiBusy, setAiBusy] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<AddTransactionFormValues>({
    resolver: zodResolver(addTransactionSchema.superRefine((data, ctx) => {
      if (data.walletId && !wallets?.some(w => w.id === data.walletId))
        ctx.addIssue({ code: "custom", path: ["walletId"], message: "Chọn ví khả dụng" });
      if (data.tabType === "TRANSFER" && data.destinationWalletId && !wallets?.some(w => w.id === data.destinationWalletId))
        ctx.addIssue({ code: "custom", path: ["destinationWalletId"], message: "Chọn ví nhận khả dụng" });
      if (data.familyId && !families.groups.some(g => g.id === data.familyId))
        ctx.addIssue({ code: "custom", path: ["familyId"], message: "Chọn lại nhóm gia đình" });
    })),
    defaultValues: {
      tabType: "EXPENSE",
      amount: 0,
      walletId: "",
      destinationWalletId: "",
      categoryId: "",
      transactionDate: getLocalDatetimeString(),
      note: "",
      imageUrl: "",
      familyId: "", familyCategory: "",
    },
  });

  const [activeTab, currentWalletId, currentDestWalletId, currentImageUrl] = useWatch({
    control,
    name: ["tabType", "walletId", "destinationWalletId", "imageUrl"],
  });
  const familyId = useWatch({ control, name: "familyId" });
  const transactionDate = useWatch({ control, name: "transactionDate" });
  const future = transactionDate.slice(0, 10) > getLocalDatetimeString().slice(0, 10);

  useEffect(() => {
    if (open) {
      fetchAllCategories();
      const now = getLocalDatetimeString();
      setValue("transactionDate", initialDate ? initialDate + now.slice(10) : now);
    }
  }, [open, initialDate, fetchAllCategories, setValue]);

  useEffect(() => {
    if (!wallets?.length || currentWalletId) return;
    setValue("walletId", wallets[0].id);
    if (wallets.length > 1 && !currentDestWalletId) {
      setValue("destinationWalletId", wallets[1].id);
    }
  }, [wallets, currentWalletId, currentDestWalletId, setValue]);

  const filteredCategories = categories.filter((c) => c.type === activeTab);

  const handleAiFillFromText = async () => {
    const text = aiPrompt.trim();
    if (!text || aiBusy) return;
    setAiBusy(true);
    try {
      const res = await aiService.chat(text);
      const draft = res.draft ?? res.drafts?.[0];
      if (!draft) {
        toast.info(res.reply || "AI chưa tách được thông tin giao dịch. Bạn thử nói rõ số tiền hơn nhé!");
        return;
      }
      setValue("tabType", draft.type === "INCOME" ? "INCOME" : "EXPENSE", { shouldValidate: true });
      if (draft.amount > 0) {
        setValue("amount", Number(draft.amount), { shouldValidate: true });
      }
      if (draft.walletId && wallets?.some((w) => w.id === draft.walletId)) {
        setValue("walletId", draft.walletId, { shouldValidate: true });
      }
      if (draft.categoryId) {
        setValue("categoryId", draft.categoryId, { shouldValidate: true });
      }
      if (draft.transactionDate) {
        setValue("transactionDate", draft.transactionDate.slice(0, 16), { shouldValidate: true });
      }
      if (draft.note) {
        setValue("note", draft.note, { shouldValidate: true });
      }
      if (draft.warningMessage) {
        toast.warning(draft.warningMessage);
      } else {
        toast.success("AI đã tự điền sẵn thông tin — bạn kiểm tra rồi bấm Lưu nhé!");
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể phân tích câu nói bằng AI."));
    } finally {
      setAiBusy(false);
    }
  };

  const handleAiScanReceipt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ảnh hóa đơn tối đa 5MB.");
      return;
    }
    setAiBusy(true);
    try {
      const scan = await aiService.scanReceipt(file);
      setValue("tabType", "EXPENSE", { shouldValidate: true });
      if (scan.amount > 0) {
        setValue("amount", Number(scan.amount), { shouldValidate: true });
      }
      if (scan.suggestedCategoryId) {
        setValue("categoryId", scan.suggestedCategoryId, { shouldValidate: true });
      }
      if (scan.transactionDate) {
        setValue("transactionDate", scan.transactionDate.slice(0, 16), { shouldValidate: true });
      }
      if (scan.note || scan.merchantName) {
        setValue("note", scan.note || scan.merchantName || "", { shouldValidate: true });
      }
      toast.success(
        scan.merchantName
          ? `Đã đọc hóa đơn ${scan.merchantName} — bạn kiểm tra rồi bấm Lưu nhé!`
          : "Đã đọc hóa đơn — bạn kiểm tra rồi bấm Lưu nhé!"
      );
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể quét ảnh hóa đơn."));
    } finally {
      setAiBusy(false);
    }
  };

  const handleClose = () => {
    if (savingRef.current) return;
    setAiPrompt("");
    reset({
      tabType: "EXPENSE",
      amount: 0,
      walletId: "",
      destinationWalletId: "",
      categoryId: "",
      transactionDate: getLocalDatetimeString(),
      note: "",
      imageUrl: "",
      familyId: "", familyCategory: "",
    });
    onOpenChange(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingImage(true);
      const url = await transactionService.uploadInvoice(file);
      setValue("imageUrl", url);
      toast.success("Đã đính kèm ảnh hóa đơn");
    } catch {
      toast.error("Tải ảnh hóa đơn thất bại");
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const onSubmit = async (values: AddTransactionFormValues) => {
    if (savingRef.current) return;
    const formattedDate =
      values.transactionDate.length === 16
        ? `${values.transactionDate}:00`
        : values.transactionDate;

    let saved: boolean;
    savingRef.current = true;
    try {
      if (values.tabType === "TRANSFER") {
        saved = await transferMoney({
          sourceWalletId: values.walletId,
          destinationWalletId: values.destinationWalletId,
          amount: values.amount,
          transactionDate: formattedDate,
          note: values.note.trim() || undefined,
        });
      } else {
        saved = await createTransaction({
          walletId: values.walletId,
          categoryId: values.categoryId,
          amount: values.amount,
          type: values.tabType,
          transactionDate: formattedDate,
          note: values.note.trim() || undefined,
          imageUrl: values.imageUrl || undefined,
        }, values.tabType === "EXPENSE" && values.familyId && values.familyCategory
          ? { groupId: values.familyId, familyCategory: values.familyCategory }
          : undefined);
      }
    } finally {
      savingRef.current = false;
    }
    if (saved) handleClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="mobile-transaction-dialog flex max-h-5/6 flex-col rounded-2xl border-border bg-card p-4 md:max-w-lg md:p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-foreground">
            Thêm giao dịch mới
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Ghi chép thu chi hàng ngày, chuyển tiền hoặc nhờ MoniQ AI điền sẵn.
          </DialogDescription>
        </DialogHeader>

        {/* Thanh nhập nhanh bằng MoniQ AI */}
        <div
          data-tour="tx-ai-quickfill"
          className="flex flex-col gap-2 rounded-xl border border-primary/20 bg-primary/5 p-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Điền nhanh bằng MoniQ AI
            </span>
            <input
              ref={aiReceiptInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleAiScanReceipt}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={aiBusy || submitting}
              onClick={() => aiReceiptInputRef.current?.click()}
              className="h-7 gap-1 px-2 text-xs text-primary hover:bg-primary/10 hover:text-primary"
            >
              <ScanLine className="size-3.5" aria-hidden="true" />
              Quét hóa đơn
            </Button>
          </div>
          <div className="flex items-center gap-1.5">
            <Input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleAiFillFromText();
                }
              }}
              disabled={aiBusy || submitting}
              placeholder="VD: ăn phở bò 55k hôm qua bằng tiền mặt..."
              className="h-8 flex-1 border-border bg-card text-xs"
            />
            <Button
              type="button"
              size="sm"
              disabled={aiBusy || submitting || !aiPrompt.trim()}
              onClick={() => void handleAiFillFromText()}
              className="h-8 shrink-0 gap-1 px-3 text-xs font-semibold"
            >
              {aiBusy ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="size-3.5" aria-hidden="true" />
              )}
              Tự điền
            </Button>
          </div>
        </div>

        <Tabs
          data-tour="tx-field-tabs"
          value={activeTab}
          onValueChange={(val) => {
            setValue("tabType", val as TabType);
            setValue("categoryId", "");
            setValue("familyId", "");
            setValue("familyCategory", "");
          }}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-3 h-10 p-1 rounded-xl bg-muted">
            <TabsTrigger value="INCOME" className="text-xs gap-1.5 rounded-lg">
              <ArrowUpRight className="size-3.5 text-primary" /> Thu nhập
            </TabsTrigger>
            <TabsTrigger value="EXPENSE" className="text-xs gap-1.5 rounded-lg">
              <ArrowDownLeft className="size-3.5 text-destructive" /> Chi tiêu
            </TabsTrigger>
            <TabsTrigger value="TRANSFER" className="text-xs gap-1.5 rounded-lg">
              <ArrowLeftRight className="size-3.5 text-primary" /> Chuyển tiền
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <form
          onSubmit={event => void handleSubmit(onSubmit)(event)}
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain py-1 pr-1"
        >
          {!wallets && <LoadMessage error={walletResult?.error} retry={refreshWallets} loadingText="Đang tải danh sách ví…" />}
          {/* Số tiền */}
          <div data-tour="tx-field-amount" className="flex flex-col gap-1.5">
            <Label htmlFor="add-amount" className="text-xs font-semibold text-foreground">
              Số tiền (VNĐ) <span className="text-destructive">*</span>
            </Label>
            <Controller
              control={control}
              name="amount"
              render={({ field }) => (
                <MoneyInput
                  asNumber
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onBlur={field.onBlur}
                  onValueChange={field.onChange}
                              id="add-amount"
                              placeholder="0"
                              className="border-border focus-visible:ring-primary text-base font-bold"
                              aria-invalid={!!errors.amount}
                />
              )}
            />
            {errors.amount && (
              <span className="text-xs text-destructive">{errors.amount.message}</span>
            )}
          </div>

          {/* Ví & Danh mục / Ví nhận */}
          <div data-tour="tx-field-wallet-cat" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="add-wallet" className="text-xs font-semibold text-foreground">
                {activeTab === "TRANSFER" ? "Từ ví" : "Ví thanh toán"}{" "}
                <span className="text-destructive">*</span>
              </Label>
              <select
                id="add-wallet"
                {...register("walletId")}
                value={currentWalletId}
                disabled={!wallets}
                className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="">-- Chọn ví --</option>
                {wallets?.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({new Intl.NumberFormat("vi-VN").format(w.balance)} đ)
                  </option>
                ))}
              </select>
              {errors.walletId && (
                <span className="text-xs text-destructive">{errors.walletId.message}</span>
              )}
            </div>

            {activeTab === "TRANSFER" ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="add-dest-wallet" className="text-xs font-semibold text-foreground">
                  Đến ví <span className="text-destructive">*</span>
                </Label>
                <select
                  id="add-dest-wallet"
                  {...register("destinationWalletId")}
                  value={currentDestWalletId}
                  disabled={!wallets}
                  className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="">-- Chọn ví nhận --</option>
                  {wallets?.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
                {errors.destinationWalletId && (
                  <span className="text-xs text-destructive">
                    {errors.destinationWalletId.message}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="add-category" className="text-xs font-semibold text-foreground">
                  Danh mục <span className="text-destructive">*</span>
                </Label>
                <select
                  id="add-category"
                  {...register("categoryId")}
                  className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="">-- Chọn danh mục --</option>
                  {filteredCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {errors.categoryId && (
                  <span className="text-xs text-destructive">{errors.categoryId.message}</span>
                )}
              </div>
            )}
          </div>

          {/* Thời gian & Ghi chú */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div data-tour="tx-field-date" className="flex flex-col gap-1.5">
              <Label htmlFor="add-date" className="text-xs font-semibold text-foreground">
                Thời gian <span className="text-destructive">*</span>
              </Label>
              <Input
                id="add-date"
                type="datetime-local"
                className="border-border focus-visible:ring-primary text-xs"
                {...register("transactionDate")}
                aria-invalid={!!errors.transactionDate}
              />
              {future && <p className="text-xs font-medium text-destructive" role="alert">
                Bạn đang chọn ngày tương lai. Lưu giao dịch sẽ cập nhật số dư ví ngay hôm nay.
              </p>}
              {errors.transactionDate && (
                <span className="text-xs text-destructive">
                  {errors.transactionDate.message}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="add-note" className="text-xs font-semibold text-foreground">
                Ghi chú
              </Label>
              <Input
                id="add-note"
                placeholder="VD: Ăn trưa, Tiền điện..."
                className="border-border focus-visible:ring-primary text-xs"
                {...register("note")}
                aria-invalid={!!errors.note}
              />
              {errors.note && (
                <span className="text-xs text-destructive">{errors.note.message}</span>
              )}
            </div>
          </div>

          {activeTab === "EXPENSE" && families.error && <p className="text-xs text-destructive">{families.error}</p>}
          {activeTab === "EXPENSE" && families.groups.length > 0 && (
            <fieldset className="grid gap-2" disabled={submitting}>
              <Label htmlFor="add-family">Chia sẻ với gia đình (tùy chọn)</Label>
              <select id="add-family" className={familySelectStyle}
                {...register("familyId", { onChange: () => setValue("familyCategory", "") })}>
                <option value="">Chỉ mình tôi</option>
                {families.groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
              {errors.familyId && <p className="text-xs text-destructive">{errors.familyId.message}</p>}
              {familyId && <>
                <select aria-label="Danh mục chung" className={familySelectStyle} {...register("familyCategory")}>
                  <CategoryOptions />
                </select>
                {errors.familyCategory && <p className="text-xs text-destructive">{errors.familyCategory.message}</p>}
                <p className="text-xs text-muted-foreground">{privacy}</p>
              </>}
            </fieldset>
          )}
          {/* Upload Ảnh Hóa đơn Cloudinary */}
          {activeTab !== "TRANSFER" && (
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Đính kèm ảnh hóa đơn (tùy chọn)
              </Label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />

              {currentImageUrl ? (
                <div className="flex items-center justify-between p-2 rounded-xl border border-border bg-muted">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={currentImageUrl}
                      alt="Hóa đơn"
                      className="size-12 rounded-lg object-cover border border-border"
                    />
                    <span className="text-xs font-medium text-primary">
                      Đã đính kèm ảnh hóa đơn
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setValue("imageUrl", "")}
                    className="h-8 text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 p-2.5 rounded-xl border border-dashed border-border text-xs text-muted-foreground hover:bg-muted hover:border-primary transition-colors cursor-pointer"
                >
                  {uploadingImage ? (
                    <Loader2 className="size-4 animate-spin text-primary" />
                  ) : (
                    <ImagePlus className="size-4 text-primary" />
                  )}
                  <span>
                    {uploadingImage ? "Đang tải lên Cloudinary..." : "Chọn ảnh hóa đơn"}
                  </span>
                </button>
              )}
            </div>
          )}

          <DialogFooter className="border-t border-border pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={submitting || uploadingImage}
              className="border-border text-foreground"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              data-tour="tx-field-submit"
              disabled={!wallets || submitting || uploadingImage}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin mr-1.5" /> Đang lưu...
                </>
              ) : (
                future ? "Ghi vào ví ngay" : "Lưu giao dịch"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddTransactionModal;
