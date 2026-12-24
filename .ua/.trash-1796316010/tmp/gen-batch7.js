const fs = require("fs");
const path = require("path");

const UA = "F:/DOANTOTNGHIEP/.ua";
const batches = JSON.parse(fs.readFileSync(path.join(UA, "intermediate/batches.json"), "utf8"));
const batch = batches.batches.find((b) => b.batchIndex === 7);
const importData = batch.batchImportData;

const F = (p) => "file:" + p;
const FN = (p, n) => "function:" + p + ":" + n;

const P = {
  catTable: "Frontend/src/components/admin/content/CategoryTable.tsx",
  catCreate: "Frontend/src/components/admin/dialog/CategoryCreateDialog.tsx",
  catEdit: "Frontend/src/components/admin/dialog/CategoryEditDialog.tsx",
  userCreate: "Frontend/src/components/admin/dialog/UserCreateDialog.tsx",
  userEdit: "Frontend/src/components/admin/dialog/UserEditDialog.tsx",
  catFilter: "Frontend/src/components/admin/sidebar/CategoryFilterBar.tsx",
  budgetCreate: "Frontend/src/components/budget/dialog/BudgetCreateDialog.tsx",
  catCard: "Frontend/src/components/category/content/CategoryCard.tsx",
  userCatCreate: "Frontend/src/components/category/dialog/UserCategoryCreateDialog.tsx",
  userCatEdit: "Frontend/src/components/category/dialog/UserCategoryEditDialog.tsx",
  greeting: "Frontend/src/components/layout/DashboardGreeting.tsx",
  changePwd: "Frontend/src/components/profile/ChangePasswordForm.tsx",
  debtLedger: "Frontend/src/components/savings/DebtLedger.tsx",
  savingGoals: "Frontend/src/components/savings/SavingGoals.tsx",
  helpers: "Frontend/src/components/savings/helpers.ts",
  shared: "Frontend/src/components/savings/shared.tsx",
  txFilter: "Frontend/src/components/transaction/content/TransactionFilterBar.tsx",
  txTable: "Frontend/src/components/transaction/content/TransactionTable.tsx",
  txAdd: "Frontend/src/components/transaction/dialog/AddTransactionModal.tsx",
  txDetail: "Frontend/src/components/transaction/dialog/TransactionDetailDialog.tsx",
  txEdit: "Frontend/src/components/transaction/dialog/TransactionEditDialog.tsx",
  txTrash: "Frontend/src/components/transaction/dialog/TransactionTrashDialog.tsx",
  button: "Frontend/src/components/ui/button.tsx",
  dialog: "Frontend/src/components/ui/dialog.tsx",
};

const fileNodes = [
  {
    p: P.catTable,
    summary:
      "Bảng danh mục dùng chung cho cả khu vực admin và người dùng: render icon theo tên lưu trong DB, hiển thị badge loại/trạng thái, chọn pageSize và phân trang phía client.",
    tags: ["component", "data-table", "pagination", "category-management"],
    complexity: "complex",
    languageNotes:
      "Xuất helper renderCategoryIcon để các dialog và bảng khác tái sử dụng cùng bộ icon lucide thay vì lặp lại bảng ánh xạ.",
  },
  {
    p: P.catCreate,
    summary:
      "Dialog tạo danh mục hệ thống cho admin: validate tên/loại/icon/mã màu HEX bằng Zod rồi gọi categoryService.createAdminCategory.",
    tags: ["component", "dialog", "form-validation", "category-management"],
    complexity: "moderate",
  },
  {
    p: P.catEdit,
    summary:
      "Dialog chỉnh sửa danh mục hệ thống phía admin, nạp giá trị hiện tại vào form Zod và cập nhật qua categoryService.updateAdminCategory.",
    tags: ["component", "dialog", "form-validation", "admin"],
    complexity: "complex",
  },
  {
    p: P.userCreate,
    summary:
      "Dialog tạo người dùng trong trang quản trị: kiểm tra email và mật khẩu tối thiểu 8 ký tự bằng Zod trước khi gọi adminService.createUser.",
    tags: ["component", "dialog", "user-management", "form-validation"],
    complexity: "complex",
  },
  {
    p: P.userEdit,
    summary:
      "Dialog cập nhật thông tin người dùng (họ tên, bio, ảnh đại diện) trong trang quản trị, lưu qua adminService.updateUser.",
    tags: ["component", "dialog", "user-management", "form-validation"],
    complexity: "complex",
  },
  {
    p: P.catFilter,
    summary:
      "Thanh lọc danh mục của admin: hiển thị số lượng tổng/thu/chi, ô tìm kiếm theo từ khóa, nút đặt lại và nút mở dialog tạo danh mục.",
    tags: ["component", "filter-bar", "search", "admin"],
    complexity: "moderate",
  },
  {
    p: P.budgetCreate,
    summary:
      "Dialog tạo ngân sách theo danh mục chi tiêu và kỳ tháng; schema Zod chặn kỳ trong quá khứ, sau đó gọi useBudgetStore.createBudget.",
    tags: ["component", "dialog", "budget", "form-validation"],
    complexity: "moderate",
  },
  {
    p: P.catCard,
    summary:
      "Thẻ hiển thị một danh mục của người dùng: icon màu theo loại thu/chi, badge mặc định/hệ thống và các nút sửa, xóa.",
    tags: ["component", "card", "category-management", "ui"],
    complexity: "moderate",
  },
  {
    p: P.userCatCreate,
    summary:
      "Dialog người dùng tạo danh mục cá nhân: chọn loại thu/chi, bộ icon preset và màu, validate bằng Zod rồi gọi useCategoryStore.createCategory.",
    tags: ["component", "dialog", "category-management", "form-validation"],
    complexity: "complex",
  },
  {
    p: P.userCatEdit,
    summary:
      "Dialog chỉnh sửa danh mục cá nhân: đồng bộ giá trị ban đầu từ danh mục đang chọn (kể cả icon/màu mặc định) và gọi useCategoryStore.updateCategory.",
    tags: ["component", "dialog", "category-management", "form-validation"],
    complexity: "complex",
  },
  {
    p: P.greeting,
    summary:
      "Khối chào mừng trên dashboard: hiển thị lời chào theo tên người dùng đăng nhập, tháng hiện tại và nút mở modal thêm giao dịch.",
    tags: ["component", "dashboard", "layout", "ui"],
    complexity: "simple",
  },
  {
    p: P.changePwd,
    summary:
      "Form đổi mật khẩu trong trang hồ sơ: Zod ràng buộc mật khẩu mới tối thiểu 8 ký tự và xác nhận phải khớp trước khi gọi authService.changePassword.",
    tags: ["component", "form-validation", "profile", "auth"],
    complexity: "moderate",
    languageNotes:
      "Dùng schema refine để so sánh confirmPassword với newPassword, tránh phải validate thủ công trong hàm submit.",
  },
  {
    p: P.debtLedger,
    summary:
      "Sổ nợ: tổng dư nợ còn phải trả, danh sách khoản vay kèm tiến độ, cùng các dialog tạo nợ, ghi nhận trả nợ (gốc/lãi) và xem chi tiết lịch sử trả.",
    tags: ["component", "debt", "savings", "dialog"],
    complexity: "complex",
  },
  {
    p: P.savingGoals,
    summary:
      "Khu vực mục tiêu tiết kiệm: thẻ mục tiêu với tiến độ, công tắc tính vào tổng tài sản theo ví và dialog nạp/rút/sửa/xóa mục tiêu.",
    tags: ["component", "savings", "goal-tracking", "dialog"],
    complexity: "complex",
  },
  {
    p: P.helpers,
    summary:
      "Bộ helper dùng chung cho module tiết kiệm và nợ: format tiền VND, ngày ngắn, class cho select, đọc giá trị FormData và hook useRequest tự hủy request cũ.",
    tags: ["utility", "formatting", "hook", "data-fetching"],
    complexity: "simple",
    languageNotes:
      "useRequest bọc AbortController và so sánh version/load để bỏ qua kết quả của request đã lỗi thời.",
  },
  {
    p: P.shared,
    summary:
      "Các thành phần UI dùng lại trong module tiết kiệm: trạng thái tải/lỗi, field có nhãn, ô nhập tiền, dialog hành động chung và ô chọn ví.",
    tags: ["component", "shared-ui", "savings", "dialog"],
    complexity: "moderate",
  },
  {
    p: P.txFilter,
    summary:
      "Thanh lọc giao dịch phía người dùng: tab thu/chi/chuyển khoản, tìm kiếm có debounce, lọc theo ví, danh mục, khoảng ngày và khoảng số tiền, kèm nút đặt lại.",
    tags: ["component", "filter-bar", "transaction", "search"],
    complexity: "complex",
    languageNotes:
      "Tách keywordInput khỏi bộ lọc trong store và debounce để tránh gọi API mỗi lần gõ phím.",
  },
  {
    p: P.txTable,
    summary:
      "Bảng giao dịch phía người dùng: header sticky, skeleton khi tải, badge loại giao dịch, hiển thị số dư sau giao dịch và hành động xem/sửa/xóa.",
    tags: ["component", "data-table", "transaction", "sticky-header"],
    complexity: "complex",
  },
  {
    p: P.txAdd,
    summary:
      "Modal thêm giao dịch với 3 tab Thu/Chi/Chuyển khoản, Zod kiểm tra chéo (ví đích khác ví nguồn, bắt buộc danh mục), tải hóa đơn và gọi store tạo giao dịch hoặc chuyển tiền.",
    tags: ["component", "dialog", "transaction", "form-validation"],
    complexity: "complex",
    languageNotes:
      "Dùng useWatch + superRefine để validate theo tabType, và Controller cho các trường số tiền/ngày giờ.",
  },
  {
    p: P.txDetail,
    summary:
      "Dialog xem chi tiết giao dịch: icon danh mục, số tiền, ví, thời gian, số dư sau giao dịch, ghi chú và lối tắt sang chỉnh sửa.",
    tags: ["component", "dialog", "transaction", "detail-view"],
    complexity: "complex",
  },
  {
    p: P.txEdit,
    summary:
      "Dialog chỉnh sửa giao dịch và chuyển khoản: cho phép đổi ví, ví đích, danh mục, thời gian, ghi chú và tải lại hóa đơn trước khi cập nhật.",
    tags: ["component", "dialog", "transaction", "form-validation"],
    complexity: "complex",
    languageNotes:
      "Phân nhánh isTransfer trong schema để dùng chung một dialog cho cả giao dịch thường và chuyển khoản.",
  },
  {
    p: P.txTrash,
    summary:
      "Dialog thùng rác giao dịch: liệt kê các giao dịch đã xóa mềm và cho phép khôi phục hoặc xóa vĩnh viễn.",
    tags: ["component", "dialog", "transaction", "soft-delete"],
    complexity: "moderate",
  },
  {
    p: P.button,
    summary:
      "Nút bấm dùng chung dựa trên primitive của @animate-ui: biến thể cva (default/outline/secondary/ghost/destructive/link), nhiều kích thước và hiệu ứng tapScale.",
    tags: ["component", "ui", "design-system", "variants"],
    complexity: "moderate",
    languageNotes:
      "Chỉ dùng semantic token (bg-primary, text-destructive, border-border) nên tự thích ứng dark mode.",
  },
  {
    p: P.dialog,
    summary:
      "Bộ component Dialog của shadcn/ui (trigger, portal, overlay, content, header, footer, title, description) làm nền cho toàn bộ modal trong ứng dụng.",
    tags: ["component", "ui", "modal", "design-system"],
    complexity: "moderate",
  },
];

const fnNodes = [
  // CategoryTable
  {
    p: P.catTable,
    name: "renderCategoryIcon",
    lineRange: [36, 53],
    summary:
      "Ánh xạ tên icon dạng chuỗi (giá trị lưu trong DB) sang component icon lucide tương ứng, trả về icon mặc định khi không khớp.",
    tags: ["utility", "icon-mapping", "rendering"],
    complexity: "simple",
    exported: true,
  },
  {
    p: P.catTable,
    name: "CategoryTable",
    lineRange: [63, 256],
    summary:
      "Hiển thị danh sách danh mục với phân trang client-side và pageSize tùy chọn; mỗi dòng có badge loại/trạng thái cùng các nút sửa, bật/tắt và xóa vĩnh viễn.",
    tags: ["component", "data-table", "pagination", "admin"],
    complexity: "complex",
    exported: true,
  },
  // CategoryCreateDialog
  {
    p: P.catCreate,
    name: "CategoryCreateDialog",
    lineRange: [45, 216],
    summary:
      "Form tạo danh mục hệ thống: schema Zod (tên ≥ 2 ký tự, loại thu/chi, icon, mã màu HEX), chọn icon/màu trực quan và gọi categoryService.createAdminCategory.",
    tags: ["component", "dialog", "form-validation", "category-management"],
    complexity: "moderate",
    exported: true,
  },
  // CategoryEditDialog
  {
    p: P.catEdit,
    name: "CategoryEditDialog",
    lineRange: [47, 221],
    summary:
      "Form chỉnh sửa danh mục hệ thống: nạp lại tên/loại/icon/màu khi mở, validate bằng Zod và gọi categoryService.updateAdminCategory.",
    tags: ["component", "dialog", "form-validation", "admin"],
    complexity: "moderate",
    exported: true,
  },
  // UserCreateDialog
  {
    p: P.userCreate,
    name: "UserCreateDialog",
    lineRange: [58, 227],
    summary:
      "Form tạo người dùng của admin: validate email, mật khẩu tối thiểu 8 ký tự, gọi adminService.createUser rồi reset form khi thành công.",
    tags: ["component", "dialog", "user-management", "form-validation"],
    complexity: "moderate",
    exported: true,
  },
  // UserEditDialog
  {
    p: P.userEdit,
    name: "UserEditDialog",
    lineRange: [50, 208],
    summary:
      "Form cập nhật hồ sơ người dùng của admin: đồng bộ giá trị từ user được chọn và gửi thay đổi qua adminService.updateUser.",
    tags: ["component", "dialog", "user-management", "form-validation"],
    complexity: "moderate",
    exported: true,
  },
  // CategoryFilterBar
  {
    p: P.catFilter,
    name: "CategoryFilterBar",
    lineRange: [20, 100],
    summary:
      "Hiển thị số lượng danh mục tổng/thu/chi, ô tìm kiếm từ khóa có debounce, nút đặt lại bộ lọc và nút mở dialog tạo danh mục.",
    tags: ["component", "filter-bar", "search", "admin"],
    complexity: "moderate",
    exported: true,
  },
  // BudgetCreateDialog
  {
    p: P.budgetCreate,
    name: "BudgetCreateDialog",
    lineRange: [52, 169],
    summary:
      "Dialog tạo ngân sách: chọn danh mục chi tiêu và kỳ tháng (không cho chọn kỳ đã qua), gọi createBudget của store rồi trả kỳ vừa tạo cho trang cha.",
    tags: ["component", "dialog", "budget", "form-validation"],
    complexity: "moderate",
    exported: true,
  },
  // CategoryCard
  {
    p: P.catCard,
    name: "CategoryCard",
    lineRange: [14, 98],
    summary:
      "Thẻ danh mục cá nhân: icon theo màu, tên, badge loại thu/chi cùng nhãn mặc định/hệ thống và hai nút sửa, xóa.",
    tags: ["component", "card", "category-management", "ui"],
    complexity: "moderate",
    exported: true,
  },
  // UserCategoryCreateDialog
  {
    p: P.userCatCreate,
    name: "UserCategoryCreateDialog",
    lineRange: [69, 265],
    summary:
      "Form người dùng tạo danh mục riêng: chọn loại thu/chi, icon preset, màu; tự thêm tiền tố nhận diện danh mục người dùng và gọi useCategoryStore.createCategory.",
    tags: ["component", "dialog", "category-management", "form-validation"],
    complexity: "moderate",
    exported: true,
  },
  // UserCategoryEditDialog
  {
    p: P.userCatEdit,
    name: "UserCategoryEditDialog",
    lineRange: [72, 280],
    summary:
      "Form chỉnh sửa danh mục cá nhân: đồng bộ tên/loại/icon/màu từ danh mục đang chọn và gọi useCategoryStore.updateCategory.",
    tags: ["component", "dialog", "category-management", "form-validation"],
    complexity: "complex",
    exported: true,
  },
  // DashboardGreeting
  {
    p: P.greeting,
    name: "DashboardGreeting",
    lineRange: [6, 36],
    summary:
      "Lấy tên người dùng từ useAuthStore, hiển thị lời chào kèm tháng/năm hiện tại và quản lý state mở modal thêm giao dịch.",
    tags: ["component", "dashboard", "layout", "state-management"],
    complexity: "simple",
    exported: true,
  },
  // ChangePasswordForm
  {
    p: P.changePwd,
    name: "ChangePasswordForm",
    lineRange: [31, 140],
    summary:
      "Form đổi mật khẩu: Zod kiểm tra độ dài mật khẩu mới và xác nhận khớp, gọi authService.changePassword, reset form và hiển thị lỗi dưới từng ô nhập.",
    tags: ["component", "form-validation", "profile", "auth"],
    complexity: "moderate",
    exported: true,
  },
  // DebtLedger
  {
    p: P.debtLedger,
    name: "NewDebtDialog",
    lineRange: [18, 69],
    summary:
      "Dialog tạo khoản nợ mới: nhập tên, chủ nợ, số tiền và hạn trả, kiểm tra số tiền nguyên dương rồi gọi debtService.create.",
    tags: ["component", "dialog", "debt", "form-validation"],
    complexity: "moderate",
    exported: false,
  },
  {
    p: P.debtLedger,
    name: "RepaymentDialog",
    lineRange: [71, 114],
    summary:
      "Dialog ghi nhận trả nợ: tách phần gốc và lãi, chọn ví nguồn và gọi debtService.repay kèm làm mới danh sách.",
    tags: ["component", "dialog", "debt", "payment"],
    complexity: "moderate",
    exported: false,
  },
  {
    p: P.debtLedger,
    name: "DebtDetailDialog",
    lineRange: [116, 165],
    summary:
      "Dialog chi tiết khoản nợ: tải debtService.detail, hiển thị dư nợ và lịch sử trả (gốc/lãi), mở tiếp dialog ghi nhận trả nợ.",
    tags: ["component", "dialog", "debt", "detail-view"],
    complexity: "moderate",
    exported: false,
  },
  {
    p: P.debtLedger,
    name: "DebtLedger",
    lineRange: [167, 225],
    summary:
      "Trang sổ nợ: tải danh sách khoản nợ, tính tổng dư nợ còn phải trả và điều phối các dialog tạo nợ, xem chi tiết.",
    tags: ["component", "debt", "savings", "state-management"],
    complexity: "moderate",
    exported: true,
  },
  // SavingGoals
  {
    p: P.savingGoals,
    name: "GoalAssetSwitch",
    lineRange: [23, 82],
    summary:
      "Công tắc bật/tắt việc tính ví của mục tiêu vào tổng tài sản, gọi walletService.transferState và đồng bộ trạng thái cục bộ.",
    tags: ["component", "savings", "toggle", "wallet"],
    complexity: "moderate",
    exported: false,
  },
  {
    p: P.savingGoals,
    name: "GoalCard",
    lineRange: [84, 133],
    summary:
      "Thẻ mục tiêu tiết kiệm hiển thị số tiền đã đạt so với mục tiêu, thanh tiến độ và menu hành động nạp/rút/sửa/xóa.",
    tags: ["component", "card", "savings", "progress"],
    complexity: "moderate",
    exported: false,
  },
  {
    p: P.savingGoals,
    name: "GoalDialog",
    lineRange: [135, 228],
    summary:
      "Dialog đa hành động cho mục tiêu tiết kiệm: tạo, nạp, rút, sửa, xóa; validate số tiền nguyên dương và gọi savingsService tương ứng.",
    tags: ["component", "dialog", "savings", "form-validation"],
    complexity: "moderate",
    exported: false,
  },
  {
    p: P.savingGoals,
    name: "GoalCards",
    lineRange: [230, 249],
    summary:
      "Lưới thẻ mục tiêu, kèm việc tải trạng thái includeInTotal của các ví để truyền vào từng GoalCard.",
    tags: ["component", "savings", "list", "wallet"],
    complexity: "simple",
    exported: false,
  },
  {
    p: P.savingGoals,
    name: "SavingGoals",
    lineRange: [251, 285],
    summary:
      "Trang mục tiêu tiết kiệm: tải danh sách mục tiêu, hiển thị trạng thái lỗi/tải và điều phối GoalDialog theo hành động người dùng chọn.",
    tags: ["component", "savings", "goal-tracking", "state-management"],
    complexity: "moderate",
    exported: true,
  },
  // helpers
  {
    p: P.helpers,
    name: "money",
    lineRange: [7, 7],
    summary:
      "Định dạng số tiền theo Intl.NumberFormat vi-VN với đơn vị VND, dùng chung cho mọi màn hình tiết kiệm và nợ.",
    tags: ["utility", "formatting", "currency"],
    complexity: "simple",
    exported: true,
  },
  {
    p: P.helpers,
    name: "useRequest",
    lineRange: [19, 42],
    summary:
      "Hook tải dữ liệu bất đồng bộ: hủy request cũ bằng AbortController, trả về result (data hoặc error) và hàm refresh để tải lại.",
    tags: ["hook", "data-fetching", "error-handling", "utility"],
    complexity: "moderate",
    exported: true,
  },
  // shared
  {
    p: P.shared,
    name: "LoadMessage",
    lineRange: [10, 19],
    summary:
      "Hiển thị trạng thái tải hoặc lỗi kèm nút thử lại, dùng chung cho các khối dữ liệu trong module tiết kiệm.",
    tags: ["component", "shared-ui", "error-handling", "loading-state"],
    complexity: "simple",
    exported: true,
  },
  {
    p: P.shared,
    name: "ActionDialog",
    lineRange: [36, 93],
    summary:
      "Dialog hành động tổng quát: nhận submit trả Promise, khóa nút khi đang gửi, hiển thị toast thành công và đóng dialog sau khi lưu.",
    tags: ["component", "dialog", "shared-ui", "form-validation"],
    complexity: "moderate",
    exported: true,
  },
  {
    p: P.shared,
    name: "WalletField",
    lineRange: [95, 115],
    summary:
      "Ô chọn ví dùng FormData: tải danh sách ví qua useRequest, cho phép loại trừ một hoặc nhiều ví (ví nguồn/ví đích) và đánh dấu trường bắt buộc.",
    tags: ["component", "shared-ui", "wallet", "form-field"],
    complexity: "simple",
    exported: true,
  },
  // TransactionFilterBar
  {
    p: P.txFilter,
    name: "TransactionFilterBar",
    lineRange: [26, 239],
    summary:
      "Bộ lọc giao dịch: tab thu/chi/chuyển khoản, ô tìm kiếm debounce, select ví và danh mục, khoảng ngày, khoảng tiền và nút xóa toàn bộ bộ lọc.",
    tags: ["component", "filter-bar", "transaction", "search"],
    complexity: "complex",
    exported: true,
  },
  // TransactionTable
  {
    p: P.txTable,
    name: "TransactionTable",
    lineRange: [34, 334],
    summary:
      "Bảng giao dịch với header sticky, skeleton khi tải, badge loại giao dịch, số dư sau giao dịch và các nút xem chi tiết, sửa, xóa cho từng dòng.",
    tags: ["component", "data-table", "transaction", "sticky-header"],
    complexity: "complex",
    exported: true,
  },
  // AddTransactionModal
  {
    p: P.txAdd,
    name: "AddTransactionModal",
    lineRange: [92, 478],
    summary:
      "Modal thêm giao dịch 3 tab: validate chéo bằng Zod (bắt buộc ví, ví đích khác ví nguồn, bắt buộc danh mục), tải hóa đơn và gọi createTransaction/transferMoney.",
    tags: ["component", "dialog", "transaction", "form-validation"],
    complexity: "complex",
    exported: true,
  },
  // TransactionDetailDialog
  {
    p: P.txDetail,
    name: "TransactionDetailDialog",
    lineRange: [30, 231],
    summary:
      "Dialog chi tiết giao dịch: icon danh mục, số tiền, ví, thời gian, số dư sau giao dịch và nút chuyển nhanh sang chế độ chỉnh sửa.",
    tags: ["component", "dialog", "transaction", "detail-view"],
    complexity: "complex",
    exported: true,
  },
  // TransactionEditDialog
  {
    p: P.txEdit,
    name: "TransactionEditDialog",
    lineRange: [84, 456],
    summary:
      "Dialog chỉnh sửa giao dịch/chuyển khoản: nạp dữ liệu ban đầu, cho đổi ví, danh mục, thời gian, ghi chú, tải lại hóa đơn và gọi updateTransaction/updateTransfer.",
    tags: ["component", "dialog", "transaction", "form-validation"],
    complexity: "complex",
    exported: true,
  },
  // TransactionTrashDialog
  {
    p: P.txTrash,
    name: "TransactionTrashDialog",
    lineRange: [20, 157],
    summary:
      "Dialog thùng rác: tải danh sách giao dịch đã xóa mềm và cung cấp thao tác khôi phục hoặc xóa vĩnh viễn qua useTransactionStore.",
    tags: ["component", "dialog", "transaction", "soft-delete"],
    complexity: "moderate",
    exported: true,
  },
  // button
  {
    p: P.button,
    name: "Button",
    lineRange: [49, 64],
    summary:
      "Wrapper quanh primitive Button của @animate-ui, hợp nhất className qua cn và truyền hiệu ứng tapScale cho phản hồi khi nhấn.",
    tags: ["component", "ui", "design-system", "wrapper"],
    complexity: "simple",
    exported: true,
  },
  // dialog
  {
    p: P.dialog,
    name: "DialogContent",
    lineRange: [40, 79],
    summary:
      "Nội dung dialog: render overlay, portal, nút đóng tùy chọn và hiệu ứng vào/ra, đặt tại giữa màn hình với max-width theo breakpoint.",
    tags: ["component", "ui", "modal", "design-system"],
    complexity: "moderate",
    exported: true,
  },
  {
    p: P.dialog,
    name: "DialogFooter",
    lineRange: [91, 116],
    summary:
      "Chân dialog: sắp xếp các nút hành động theo hàng (đảo chiều trên mobile) và hỗ trợ nút đóng mặc định.",
    tags: ["component", "ui", "modal", "layout"],
    complexity: "simple",
    exported: true,
  },
];

const part1Files = [
  P.catTable,
  P.catCreate,
  P.catEdit,
  P.userCreate,
  P.userEdit,
  P.catFilter,
  P.budgetCreate,
  P.catCard,
  P.userCatCreate,
  P.userCatEdit,
  P.greeting,
  P.changePwd,
];
const part2Files = [
  P.debtLedger,
  P.savingGoals,
  P.helpers,
  P.shared,
  P.txFilter,
  P.txTable,
  P.txAdd,
  P.txDetail,
  P.txEdit,
  P.txTrash,
  P.button,
  P.dialog,
];

function build(partFiles) {
  const set = new Set(partFiles);
  const nodes = [];
  for (const f of fileNodes.filter((x) => set.has(x.p))) {
    nodes.push({
      id: F(f.p),
      type: "file",
      name: path.posix.basename(f.p),
      filePath: f.p,
      summary: f.summary,
      tags: f.tags,
      complexity: f.complexity,
      ...(f.languageNotes ? { languageNotes: f.languageNotes } : {}),
    });
  }
  const fns = fnNodes.filter((x) => set.has(x.p));
  for (const n of fns) {
    nodes.push({
      id: FN(n.p, n.name),
      type: "function",
      name: n.name,
      filePath: n.p,
      lineRange: n.lineRange,
      summary: n.summary,
      tags: n.tags,
      complexity: n.complexity,
    });
  }

  const edges = [];
  // imports (1:1 with batchImportData)
  for (const p of partFiles) {
    for (const target of importData[p] || []) {
      edges.push({ source: F(p), target: F(target), type: "imports", direction: "forward", weight: 0.7 });
    }
  }
  // contains + exports
  for (const n of fns) {
    edges.push({ source: F(n.p), target: FN(n.p, n.name), type: "contains", direction: "forward", weight: 1.0 });
    if (n.exported) {
      edges.push({ source: F(n.p), target: FN(n.p, n.name), type: "exports", direction: "forward", weight: 0.8 });
    }
  }
  return { nodes, edges, fns };
}

function extras(part) {
  const list = [];
  if (part === 1) {
    for (const p of [P.catCard, P.userCatCreate, P.userCatEdit]) {
      list.push({
        source: FN(p, path.posix.basename(p).replace(/\.tsx$/, "")),
        target: FN(P.catTable, "renderCategoryIcon"),
        type: "calls",
        direction: "forward",
        weight: 0.8,
      });
    }
  } else {
    list.push({
      source: FN(P.txDetail, "TransactionDetailDialog"),
      target: FN(P.catTable, "renderCategoryIcon"),
      type: "calls",
      direction: "forward",
      weight: 0.8,
    });
    for (const p of [P.txAdd, P.txEdit]) {
      list.push({
        source: F(p),
        target: F("Frontend/src/hooks/useTransactionWallets.ts"),
        type: "depends_on",
        direction: "forward",
        weight: 0.6,
      });
    }
    list.push({
      source: FN(P.shared, "WalletField"),
      target: FN(P.helpers, "useRequest"),
      type: "calls",
      direction: "forward",
      weight: 0.8,
    });
    list.push({
      source: FN(P.debtLedger, "DebtLedger"),
      target: FN(P.helpers, "useRequest"),
      type: "calls",
      direction: "forward",
      weight: 0.8,
    });
  }
  return list;
}

const totals = { nodes: 0, edges: 0 };
for (const [idx, partFiles] of [
  [1, part1Files],
  [2, part2Files],
]) {
  const { nodes, edges, fns } = build(partFiles);
  const all = edges.concat(extras(idx));
  const ids = new Set(nodes.map((n) => n.id));
  // validate
  for (const e of all) {
    if (e.source === e.target) throw new Error("self edge " + e.source);
    if (!ids.has(e.source)) throw new Error("part" + idx + " source not in part: " + e.source);
    if (!e.target.startsWith("function:") && !e.target.startsWith("file:")) throw new Error("bad target " + e.target);
  }
  const importsCount = all.filter((e) => e.type === "imports").length;
  const expectedImports = partFiles.reduce((s, p) => s + (importData[p] || []).length, 0);
  if (importsCount !== expectedImports) throw new Error("import mismatch " + importsCount + " vs " + expectedImports);
  if (nodes.length !== partFiles.length + fns.length) throw new Error("node count mismatch");
  const out = path.join(UA, "intermediate", "batch-7-part-" + idx + ".json");
  fs.writeFileSync(out, JSON.stringify({ nodes, edges: all }, null, 2));
  totals.nodes += nodes.length;
  totals.edges += all.length;
  console.log("part" + idx, "files=" + partFiles.length, "nodes=" + nodes.length, "edges=" + all.length, "imports=" + importsCount);
}
console.log("TOTAL nodes=" + totals.nodes, "edges=" + totals.edges);
