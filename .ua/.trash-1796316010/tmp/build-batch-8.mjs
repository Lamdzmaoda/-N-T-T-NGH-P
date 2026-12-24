import fs from "node:fs";
import path from "node:path";

const ROOT = "F:/DOANTOTNGHIEP";
const input = JSON.parse(fs.readFileSync(path.join(ROOT, ".ua/tmp/ua-file-analyzer-input-8.json"), "utf8"));
const importData = input.batchImportData;

const P = (p) => `Frontend/src/${p}`;

/* ---------------- file-level nodes (24) ---------------- */
const fileNodes = [
  {
    id: "file:Frontend/src/components/ui/input.tsx",
    type: "file",
    name: "input.tsx",
    filePath: P("components/ui/input.tsx"),
    summary:
      "Component Input dùng chung của design system (kiểu shadcn/ui): bọc thẻ <input> gốc, chuẩn hoá style bằng semantic token Tailwind và chuyển tiếp toàn bộ props cùng className tuỳ biến qua cn.",
    tags: ["component", "ui", "form-input", "design-system"],
    complexity: "simple",
  },
  {
    id: "file:Frontend/src/components/ui/label.tsx",
    type: "file",
    name: "label.tsx",
    filePath: P("components/ui/label.tsx"),
    summary:
      "Component Label dùng chung cho các form: gộp className tuỳ biến qua cn và chuyển tiếp props của thẻ <label>, đảm bảo nhãn hiển thị thống nhất giữa mọi form trong ứng dụng.",
    tags: ["component", "ui", "form-input", "accessibility"],
    complexity: "simple",
  },
  {
    id: "file:Frontend/src/components/ui/money-input.tsx",
    type: "file",
    name: "money-input.tsx",
    filePath: P("components/ui/money-input.tsx"),
    summary:
      "Ô nhập số tiền định dạng vi-VN (dấu chấm ngăn cách hàng nghìn, dấu phẩy cho phần thập phân): tự định dạng khi gõ, giữ vị trí con trỏ và xử lý IME, hỗ trợ trả về number (asNumber) hoặc string.",
    tags: ["component", "form-input", "money", "formatting", "caret-handling"],
    complexity: "complex",
    languageNotes:
      "Dùng useLayoutEffect để khôi phục vị trí con trỏ sau khi chuỗi được format lại, và có cờ composition để không phá bộ gõ tiếng Việt (IME).",
  },
  {
    id: "file:Frontend/src/components/ui/skeleton.tsx",
    type: "file",
    name: "skeleton.tsx",
    filePath: P("components/ui/skeleton.tsx"),
    summary:
      "Component Skeleton hiển thị placeholder nhấp nháy trong lúc chờ dữ liệu, dùng cho các trạng thái loading của bảng và lưới thẻ.",
    tags: ["component", "ui", "loading-state"],
    complexity: "simple",
  },
  {
    id: "file:Frontend/src/components/wallet/content/WalletCard.tsx",
    type: "file",
    name: "WalletCard.tsx",
    filePath: P("components/wallet/content/WalletCard.tsx"),
    summary:
      "Thẻ hiển thị một ví: icon và bảng màu theo loại ví, số dư định dạng tiền tệ, nhãn trạng thái tính vào tổng tài sản, kèm dropdown menu chỉnh sửa/xoá và bật-tắt includeInTotal.",
    tags: ["component", "wallet", "card", "ui", "presentation"],
    complexity: "moderate",
  },
  {
    id: "file:Frontend/src/components/wallet/dialog/WalletCreateDialog.tsx",
    type: "file",
    name: "WalletCreateDialog.tsx",
    filePath: P("components/wallet/dialog/WalletCreateDialog.tsx"),
    summary:
      "Dialog tạo ví mới: form react-hook-form kết hợp Zod schema (tên, loại ví, số dư ban đầu, includeInTotal), gọi createWallet của useWalletStore và reset form khi đóng.",
    tags: ["component", "dialog", "form", "validation", "wallet"],
    complexity: "complex",
    languageNotes:
      "Dùng zodResolver + z.infer để suy ra kiểu form, tuân thủ chuẩn validate 100% bằng Zod của dự án.",
  },
  {
    id: "file:Frontend/src/components/wallet/dialog/WalletDeleteDialog.tsx",
    type: "file",
    name: "WalletDeleteDialog.tsx",
    filePath: P("components/wallet/dialog/WalletDeleteDialog.tsx"),
    summary:
      "Dialog xác nhận xoá ví: hiển thị tên ví cần xoá, gọi deleteWallet của useWalletStore và tự đóng dialog sau khi thao tác xong.",
    tags: ["component", "dialog", "wallet", "confirmation"],
    complexity: "moderate",
  },
  {
    id: "file:Frontend/src/components/wallet/dialog/WalletEditDialog.tsx",
    type: "file",
    name: "WalletEditDialog.tsx",
    filePath: P("components/wallet/dialog/WalletEditDialog.tsx"),
    summary:
      "Dialog chỉnh sửa ví: nạp dữ liệu ví hiện tại vào form Zod khi mở, cho phép đổi tên/loại ví/trạng thái tính tổng rồi gọi updateWallet và làm mới danh sách ví lẫn tổng số dư.",
    tags: ["component", "dialog", "form", "validation", "wallet"],
    complexity: "complex",
  },
  {
    id: "file:Frontend/src/hooks/useTransactionWallets.ts",
    type: "file",
    name: "useTransactionWallets.ts",
    filePath: P("hooks/useTransactionWallets.ts"),
    summary:
      "Hook tải danh sách ví khả dụng cho form giao dịch khi dialog mở: song song lấy ví và mục tiêu tiết kiệm, sau đó loại bỏ những ví đã gắn với mục tiêu tiết kiệm.",
    tags: ["hook", "wallet", "data-fetching", "savings"],
    complexity: "simple",
  },
  {
    id: "file:Frontend/src/lib/errorHandler.ts",
    type: "file",
    name: "errorHandler.ts",
    filePath: P("lib/errorHandler.ts"),
    summary:
      "Chuẩn hoá mọi lỗi (axios với response backend, mất kết nối, Error thường) thành thông điệp tiếng Việt thân thiện, ưu tiên map mã lỗi qua ERROR_MESSAGES rồi mới tới message của backend.",
    tags: ["utility", "error-handling", "axios", "i18n"],
    complexity: "simple",
  },
  {
    id: "file:Frontend/src/lib/utils.ts",
    type: "file",
    name: "utils.ts",
    filePath: P("lib/utils.ts"),
    summary:
      "Module tiện ích gốc của frontend, re-export hàm cn để mọi component ghép className Tailwind an toàn và thống nhất.",
    tags: ["utility", "barrel", "tailwind", "classnames"],
    complexity: "simple",
    languageNotes:
      "Chỉ một dòng re-export cn từ package ngoài \"cn\"; toàn bộ codebase import lại qua alias @/lib/utils.",
  },
  {
    id: "file:Frontend/src/pages/Admin/AdminCategoryListPage.tsx",
    type: "file",
    name: "AdminCategoryListPage.tsx",
    filePath: P("pages/Admin/AdminCategoryListPage.tsx"),
    summary:
      "Trang quản trị danh mục: tải toàn bộ danh mục qua categoryService, lọc theo từ khoá và loại, bật/tắt trạng thái (xoá mềm) hoặc xoá vĩnh viễn, mở dialog tạo/sửa danh mục và hiển thị thẻ thống kê.",
    tags: ["page", "admin", "category", "crud"],
    complexity: "moderate",
  },
  {
    id: "file:Frontend/src/pages/User/CategoriesPage.tsx",
    type: "file",
    name: "CategoriesPage.tsx",
    filePath: P("pages/User/CategoriesPage.tsx"),
    summary:
      "Trang Danh mục của người dùng: tab Thu/Chi, tìm kiếm tức thời, phân trang phía client với chọn số dòng mỗi trang, thẻ thống kê và dialog tạo/sửa/xoá danh mục qua useCategoryStore.",
    tags: ["page", "category", "pagination", "client-side-pagination", "crud"],
    complexity: "complex",
  },
  {
    id: "file:Frontend/src/pages/User/TransactionsPage.tsx",
    type: "file",
    name: "TransactionsPage.tsx",
    filePath: P("pages/User/TransactionsPage.tsx"),
    summary:
      "Trang quản lý giao dịch: thanh lọc nâng cao, bảng giao dịch phân trang server-side, các dialog thêm/sửa/chi tiết, thùng rác và xuất Excel thông qua useTransactionStore.",
    tags: ["page", "transaction", "pagination", "server-side-pagination", "crud"],
    complexity: "complex",
  },
  {
    id: "file:Frontend/src/pages/User/WalletsPage.tsx",
    type: "file",
    name: "WalletsPage.tsx",
    filePath: P("pages/User/WalletsPage.tsx"),
    summary:
      "Trang Ví của tôi: thẻ tổng tài sản, tab lọc theo loại ví, lưới WalletCard (loại trừ ví đã gắn mục tiêu tiết kiệm) cùng các dialog tạo/sửa/xoá ví và xử lý includeInTotal.",
    tags: ["page", "wallet", "savings", "dashboard", "crud"],
    complexity: "complex",
  },
  {
    id: "file:Frontend/src/services/categoryService.ts",
    type: "file",
    name: "categoryService.ts",
    filePath: P("services/categoryService.ts"),
    summary:
      "Lớp service gọi REST API /categories cho cả người dùng và admin: lấy danh sách, tạo/cập nhật, xoá mềm, khôi phục, ẩn-hiện và xoá vĩnh viễn danh mục; luôn bóc res.data.result từ ApiResponse.",
    tags: ["service", "api-client", "category", "crud"],
    complexity: "moderate",
  },
  {
    id: "file:Frontend/src/services/savingsService.ts",
    type: "file",
    name: "savingsService.ts",
    filePath: P("services/savingsService.ts"),
    summary:
      "Service REST cho mục tiêu tiết kiệm (/savings-goals): liệt kê có AbortSignal, tạo, sửa, nạp/rút tiền và xoá mục tiêu; đồng thời export các type SavingGoal, SavingStatus và SavingGoalInput dùng chung.",
    tags: ["service", "api-client", "savings", "data-model"],
    complexity: "simple",
  },
  {
    id: "file:Frontend/src/services/walletService.ts",
    type: "file",
    name: "walletService.ts",
    filePath: P("services/walletService.ts"),
    summary:
      "Service REST cho ví (/wallets): lấy tổng số dư, danh sách ví của tôi, chi tiết ví, tạo, cập nhật, đảo trạng thái tính vào tổng (transferState) và xoá ví.",
    tags: ["service", "api-client", "wallet", "crud"],
    complexity: "simple",
  },
  {
    id: "file:Frontend/src/stores/useCategoryStore.ts",
    type: "file",
    name: "useCategoryStore.ts",
    filePath: P("stores/useCategoryStore.ts"),
    summary:
      "Zustand store quản lý danh mục: cache danh sách với cờ force, quản lý loading/submitting và phát toast thành công/thất bại cho các thao tác tạo, cập nhật, xoá danh mục.",
    tags: ["store", "zustand", "category", "state-management"],
    complexity: "moderate",
  },
  {
    id: "file:Frontend/src/stores/useTransactionStore.ts",
    type: "file",
    name: "useTransactionStore.ts",
    filePath: P("stores/useTransactionStore.ts"),
    summary:
      "Zustand store trung tâm của giao dịch: giữ bộ lọc và trang hiện tại (phân trang server-side), giao dịch gần đây, thùng rác; xử lý CRUD, chuyển tiền, khôi phục/xoá vĩnh viễn và xuất Excel, đồng bộ lại ví cùng tổng số dư sau mỗi thao tác.",
    tags: ["store", "zustand", "transaction", "state-management", "filtering"],
    complexity: "complex",
  },
  {
    id: "file:Frontend/src/stores/useWalletStore.ts",
    type: "file",
    name: "useWalletStore.ts",
    filePath: P("stores/useWalletStore.ts"),
    summary:
      "Zustand store quản lý ví và tổng tài sản: tải danh sách ví/tổng số dư, tạo, cập nhật, xoá và bật-tắt includeInTotal, tự refresh ví + tổng số dư sau mỗi thay đổi.",
    tags: ["store", "zustand", "wallet", "state-management"],
    complexity: "moderate",
  },
  {
    id: "file:Frontend/src/types/category.ts",
    type: "file",
    name: "category.ts",
    filePath: P("types/category.ts"),
    summary:
      "Định nghĩa kiểu dữ liệu danh mục dùng chung: CategoryType (EXPENSE/INCOME), Category (kèm icon, color, isDefault, isActive) và CategoryRequest cho payload tạo/cập nhật.",
    tags: ["type-definition", "category", "data-model"],
    complexity: "simple",
  },
  {
    id: "file:Frontend/src/types/transaction.ts",
    type: "file",
    name: "transaction.ts",
    filePath: P("types/transaction.ts"),
    summary:
      "Định nghĩa hợp đồng dữ liệu giao dịch: Transaction (kèm thông tin ví, danh mục, balanceAfter), các request tạo/cập nhật/chuyển khoản và TransactionFilterParams cho bộ lọc phân trang.",
    tags: ["type-definition", "transaction", "data-model"],
    complexity: "simple",
  },
  {
    id: "file:Frontend/src/types/wallet.ts",
    type: "file",
    name: "wallet.ts",
    filePath: P("types/wallet.ts"),
    summary:
      "Định nghĩa kiểu ví: WalletType (CASH/BANK/E_WALLET/CREDIT/SAVING), Wallet, TotalBalanceResponse cùng request tạo/cập nhật ví dùng xuyên suốt service, store và component.",
    tags: ["type-definition", "wallet", "data-model"],
    complexity: "simple",
  },
];

/* ---------------- function nodes ---------------- */
const fnNodes = [
  {
    id: "function:Frontend/src/components/ui/input.tsx:Input",
    type: "function",
    name: "Input",
    filePath: P("components/ui/input.tsx"),
    lineRange: [5, 17],
    summary:
      "Component input cơ bản nhận className, type và props còn lại, render thẻ <input> với style token dùng chung của design system.",
    tags: ["component", "ui", "form-input"],
    complexity: "simple",
  },
  {
    id: "function:Frontend/src/components/ui/label.tsx:Label",
    type: "function",
    name: "Label",
    filePath: P("components/ui/label.tsx"),
    lineRange: [4, 15],
    summary:
      "Component label gộp className qua cn và chuyển tiếp props xuống thẻ <label>, dùng làm nhãn trường trong mọi form.",
    tags: ["component", "ui", "form-input"],
    complexity: "simple",
  },
  {
    id: "function:Frontend/src/components/ui/money-input.tsx:MoneyInput",
    type: "function",
    name: "MoneyInput",
    filePath: P("components/ui/money-input.tsx"),
    lineRange: [86, 166],
    summary:
      "Component ô nhập tiền có state draft riêng: khi focus hiển thị số đang sửa, khi blur format lại, đồng thời xử lý composition (IME) và khôi phục vị trí con trỏ; hỗ trợ hai kiểu giá trị number hoặc string.",
    tags: ["component", "form-input", "money", "caret-handling"],
    complexity: "complex",
    languageNotes:
      "Props là discriminated union (asNumber: true → number, ngược lại string) để đảm bảo type-safe cho hai chế độ giá trị.",
  },
  {
    id: "function:Frontend/src/components/ui/money-input.tsx:formatDraftInput",
    type: "function",
    name: "formatDraftInput",
    filePath: P("components/ui/money-input.tsx"),
    lineRange: [42, 53],
    summary:
      "Chuẩn hoá chuỗi người dùng đang gõ thành dạng hiển thị có dấu chấm ngăn cách hàng nghìn, giữ phần thập phân sau dấu phẩy và bỏ các ký tự không hợp lệ.",
    tags: ["utility", "formatting", "money"],
    complexity: "simple",
  },
  {
    id: "function:Frontend/src/components/ui/money-input.tsx:findCaretPosition",
    type: "function",
    name: "findCaretPosition",
    filePath: P("components/ui/money-input.tsx"),
    lineRange: [59, 71],
    summary:
      "Tính lại vị trí con trỏ trong chuỗi đã format dựa trên số ký tự số người dùng đã gõ, giúp con trỏ không bị nhảy khi thêm dấu phân cách hàng nghìn.",
    tags: ["utility", "caret-handling", "formatting"],
    complexity: "simple",
  },
  {
    id: "function:Frontend/src/components/ui/skeleton.tsx:Skeleton",
    type: "function",
    name: "Skeleton",
    filePath: P("components/ui/skeleton.tsx"),
    lineRange: [3, 11],
    summary:
      "Component placeholder hiệu ứng nhấp nháy dùng trong trạng thái loading, nhận className để điều chỉnh kích thước.",
    tags: ["component", "ui", "loading-state"],
    complexity: "simple",
  },
  {
    id: "function:Frontend/src/components/wallet/content/WalletCard.tsx:WalletCard",
    type: "function",
    name: "WalletCard",
    filePath: P("components/wallet/content/WalletCard.tsx"),
    lineRange: [81, 202],
    summary:
      "Render một thẻ ví với cấu hình icon/màu theo WalletType, số dư định dạng vi-VN, trạng thái tính vào tổng tài sản và dropdown menu gọi các callback onEdit, onDelete, onToggleIncludeInTotal.",
    tags: ["component", "wallet", "presentation", "ui"],
    complexity: "complex",
  },
  {
    id: "function:Frontend/src/components/wallet/dialog/WalletCreateDialog.tsx:WalletCreateDialog",
    type: "function",
    name: "WalletCreateDialog",
    filePath: P("components/wallet/dialog/WalletCreateDialog.tsx"),
    lineRange: [59, 247],
    summary:
      "Dialog tạo ví: dựng form với zodResolver walletCreateSchema, theo dõi includeInTotal để tính số dư ban đầu, submit gọi createWallet rồi đóng và reset form.",
    tags: ["component", "dialog", "form", "validation"],
    complexity: "complex",
  },
  {
    id: "function:Frontend/src/components/wallet/dialog/WalletDeleteDialog.tsx:WalletDeleteDialog",
    type: "function",
    name: "WalletDeleteDialog",
    filePath: P("components/wallet/dialog/WalletDeleteDialog.tsx"),
    lineRange: [20, 79],
    summary:
      "Dialog xác nhận xoá ví: handleDelete gọi deleteWallet của store, đóng dialog khi thành công và hiển thị cảnh báo không thể hoàn tác.",
    tags: ["component", "dialog", "confirmation"],
    complexity: "moderate",
  },
  {
    id: "function:Frontend/src/components/wallet/dialog/WalletEditDialog.tsx:WalletEditDialog",
    type: "function",
    name: "WalletEditDialog",
    filePath: P("components/wallet/dialog/WalletEditDialog.tsx"),
    lineRange: [57, 226],
    summary:
      "Dialog sửa ví: useEffect reset form theo wallet đang chọn, validate bằng walletUpdateSchema rồi gọi updateWallet và reset khi đóng.",
    tags: ["component", "dialog", "form", "validation"],
    complexity: "complex",
  },
  {
    id: "function:Frontend/src/hooks/useTransactionWallets.ts:useTransactionWallets",
    type: "function",
    name: "useTransactionWallets",
    filePath: P("hooks/useTransactionWallets.ts"),
    lineRange: [6, 18],
    summary:
      "Hook bọc useRequest quanh callback tải ví và mục tiêu tiết kiệm song song, trả về danh sách ví chưa bị gắn với mục tiêu tiết kiệm khi dialog mở.",
    tags: ["hook", "data-fetching", "wallet"],
    complexity: "simple",
  },
  {
    id: "function:Frontend/src/lib/errorHandler.ts:getErrorMessage",
    type: "function",
    name: "getErrorMessage",
    filePath: P("lib/errorHandler.ts"),
    lineRange: [5, 31],
    summary:
      "Trích xuất thông điệp lỗi thân thiện từ AxiosError: map mã lỗi qua ERROR_MESSAGES, fallback về message backend, cảnh báo mất kết nối khi không có response, cuối cùng mới dùng message hoặc fallback.",
    tags: ["utility", "error-handling", "i18n"],
    complexity: "simple",
  },
  {
    id: "function:Frontend/src/pages/Admin/AdminCategoryListPage.tsx:AdminCategoryListPage",
    type: "function",
    name: "AdminCategoryListPage",
    filePath: P("pages/Admin/AdminCategoryListPage.tsx"),
    lineRange: [14, 142],
    summary:
      "Page component của admin: quản lý state danh mục/loading/filter, tải dữ liệu bằng categoryService, xử lý bật-tắt trạng thái và xoá vĩnh viễn có confirm, rồi render filter bar, bảng và các dialog.",
    tags: ["page", "admin", "crud", "data-fetching"],
    complexity: "complex",
  },
  {
    id: "function:Frontend/src/pages/User/CategoriesPage.tsx:CategoriesPage",
    type: "function",
    name: "CategoriesPage",
    filePath: P("pages/User/CategoriesPage.tsx"),
    lineRange: [35, 322],
    summary:
      "Page component danh mục người dùng: lọc theo tab/keyword, tính phân trang client-side (pageSize, currentPage, tổng trang), render lưới CategoryCard cùng skeleton loading và các dialog tạo/sửa/xoá.",
    tags: ["page", "category", "client-side-pagination", "filtering"],
    complexity: "complex",
  },
  {
    id: "function:Frontend/src/pages/User/TransactionsPage.tsx:TransactionsPage",
    type: "function",
    name: "TransactionsPage",
    filePath: P("pages/User/TransactionsPage.tsx"),
    lineRange: [24, 206],
    summary:
      "Page component giao dịch: tải dữ liệu khi mount, memo hoá cấu hình cột, định dạng tiền tệ, xử lý xoá/xem chi tiết/chỉnh sửa và điều khiển các dialog thêm, sửa, chi tiết, thùng rác.",
    tags: ["page", "transaction", "crud", "layout"],
    complexity: "complex",
  },
  {
    id: "function:Frontend/src/pages/User/WalletsPage.tsx:WalletsPage",
    type: "function",
    name: "WalletsPage",
    filePath: P("pages/User/WalletsPage.tsx"),
    lineRange: [37, 273],
    summary:
      "Page component ví: tải ví và tổng số dư, gọi useRequest lấy mục tiêu tiết kiệm để loại các ví đã liên kết, memo hoá tổng tài sản định dạng tiền và render tab, lưới WalletCard, skeleton cùng các dialog.",
    tags: ["page", "wallet", "savings", "dashboard"],
    complexity: "complex",
  },
  {
    id: "function:Frontend/src/stores/useTransactionStore.ts:syncWalletAndTransactions",
    type: "function",
    name: "syncWalletAndTransactions",
    filePath: P("stores/useTransactionStore.ts"),
    lineRange: [21, 31],
    summary:
      "Helper chạy song song việc tải lại danh sách giao dịch, giao dịch gần đây, danh sách ví và tổng số dư sau mỗi thao tác thay đổi giao dịch.",
    tags: ["utility", "state-sync", "store"],
    complexity: "simple",
  },
];

/* ---------------- non-import edges ---------------- */
const fnIdsByFile = {};
for (const f of fnNodes) (fnIdsByFile[f.filePath] ||= []).push(f.id);

const containsEdges = fnNodes.map((f) => ({
  source: `file:${f.filePath}`,
  target: f.id,
  type: "contains",
  direction: "forward",
  weight: 1.0,
}));

const exportedFns = [
  "function:Frontend/src/components/ui/input.tsx:Input",
  "function:Frontend/src/components/ui/label.tsx:Label",
  "function:Frontend/src/components/ui/money-input.tsx:MoneyInput",
  "function:Frontend/src/components/ui/skeleton.tsx:Skeleton",
  "function:Frontend/src/components/wallet/content/WalletCard.tsx:WalletCard",
  "function:Frontend/src/components/wallet/dialog/WalletCreateDialog.tsx:WalletCreateDialog",
  "function:Frontend/src/components/wallet/dialog/WalletDeleteDialog.tsx:WalletDeleteDialog",
  "function:Frontend/src/components/wallet/dialog/WalletEditDialog.tsx:WalletEditDialog",
  "function:Frontend/src/hooks/useTransactionWallets.ts:useTransactionWallets",
  "function:Frontend/src/lib/errorHandler.ts:getErrorMessage",
];
const exportsEdges = exportedFns.map((id) => {
  const fn = fnNodes.find((f) => f.id === id);
  return {
    source: `file:${fn.filePath}`,
    target: id,
    type: "exports",
    direction: "forward",
    weight: 0.8,
  };
});

const extraEdges = [
  // hook tiêu thụ store (component/hook dùng custom hook)
  {
    source: "file:Frontend/src/pages/User/CategoriesPage.tsx",
    target: "file:Frontend/src/stores/useCategoryStore.ts",
    type: "depends_on",
    direction: "forward",
    weight: 0.6,
  },
  {
    source: "file:Frontend/src/pages/User/TransactionsPage.tsx",
    target: "file:Frontend/src/stores/useTransactionStore.ts",
    type: "depends_on",
    direction: "forward",
    weight: 0.6,
  },
  {
    source: "file:Frontend/src/pages/User/WalletsPage.tsx",
    target: "file:Frontend/src/stores/useWalletStore.ts",
    type: "depends_on",
    direction: "forward",
    weight: 0.6,
  },
  {
    source: "file:Frontend/src/stores/useTransactionStore.ts",
    target: "file:Frontend/src/stores/useWalletStore.ts",
    type: "depends_on",
    direction: "forward",
    weight: 0.6,
  },
  {
    source: "file:Frontend/src/hooks/useTransactionWallets.ts",
    target: "file:Frontend/src/services/savingsService.ts",
    type: "depends_on",
    direction: "forward",
    weight: 0.6,
  },
  // render component con trong JSX
  {
    source: "file:Frontend/src/pages/User/WalletsPage.tsx",
    target: "function:Frontend/src/components/wallet/content/WalletCard.tsx:WalletCard",
    type: "contains",
    direction: "forward",
    weight: 1.0,
  },
  {
    source: "file:Frontend/src/pages/User/WalletsPage.tsx",
    target: "function:Frontend/src/components/wallet/dialog/WalletCreateDialog.tsx:WalletCreateDialog",
    type: "contains",
    direction: "forward",
    weight: 1.0,
  },
  {
    source: "file:Frontend/src/pages/User/WalletsPage.tsx",
    target: "function:Frontend/src/components/wallet/dialog/WalletDeleteDialog.tsx:WalletDeleteDialog",
    type: "contains",
    direction: "forward",
    weight: 1.0,
  },
  {
    source: "file:Frontend/src/pages/User/WalletsPage.tsx",
    target: "function:Frontend/src/components/wallet/dialog/WalletEditDialog.tsx:WalletEditDialog",
    type: "contains",
    direction: "forward",
    weight: 1.0,
  },
  // gọi component/hàm ở file khác
  {
    source: "function:Frontend/src/components/wallet/dialog/WalletCreateDialog.tsx:WalletCreateDialog",
    target: "function:Frontend/src/components/ui/money-input.tsx:MoneyInput",
    type: "calls",
    direction: "forward",
    weight: 0.8,
  },
  {
    source: "function:Frontend/src/components/wallet/dialog/WalletEditDialog.tsx:WalletEditDialog",
    target: "function:Frontend/src/components/ui/input.tsx:Input",
    type: "calls",
    direction: "forward",
    weight: 0.8,
  },
  {
    source: "function:Frontend/src/components/ui/money-input.tsx:MoneyInput",
    target: "function:Frontend/src/components/ui/money-input.tsx:formatDraftInput",
    type: "calls",
    direction: "forward",
    weight: 0.8,
  },
  {
    source: "function:Frontend/src/components/ui/money-input.tsx:MoneyInput",
    target: "function:Frontend/src/components/ui/money-input.tsx:findCaretPosition",
    type: "calls",
    direction: "forward",
    weight: 0.8,
  },
];

/* ---------------- build all nodes + edges ---------------- */
const allNodes = [...fileNodes, ...fnNodes];

const importEdges = [];
for (const [file, targets] of Object.entries(importData)) {
  for (const t of targets) {
    importEdges.push({
      source: `file:${file}`,
      target: `file:${t}`,
      type: "imports",
      direction: "forward",
      weight: 0.7,
    });
  }
}

const allEdges = [...containsEdges, ...exportsEdges, ...extraEdges, ...importEdges];

// sanity: no self edges, no dup ids
const ids = new Set();
for (const n of allNodes) {
  if (ids.has(n.id)) throw new Error("dup node " + n.id);
  ids.add(n.id);
}
for (const e of allEdges) {
  if (e.source === e.target) throw new Error("self edge " + e.source);
}

// expected import count
const expectedImports = Object.values(importData).reduce((a, v) => a + v.length, 0);
if (importEdges.length !== expectedImports) throw new Error("import mismatch");

/* ---------------- partition ---------------- */
const filesSorted = [...allNodes.filter((n) => n.filePath).map((n) => n.filePath)]
  .filter((v, i, a) => a.indexOf(v) === i)
  .sort();
const parts = 2;
const size = Math.ceil(filesSorted.length / parts);
const groups = [];
for (let i = 0; i < parts; i++) groups.push(new Set(filesSorted.slice(i * size, (i + 1) * size)));

const summary = [];
groups.forEach((group, idx) => {
  const nodes = allNodes.filter((n) => group.has(n.filePath));
  const nodeIds = new Set(nodes.map((n) => n.id));
  const edges = allEdges.filter((e) => nodeIds.has(e.source));
  const out = path.join(ROOT, `.ua/intermediate/batch-8-part-${idx + 1}.json`);
  fs.writeFileSync(out, JSON.stringify({ nodes, edges }, null, 2), "utf8");
  summary.push({ part: idx + 1, file: path.basename(out), nodes: nodes.length, edges: edges.length });
});

console.log(JSON.stringify({ totalNodes: allNodes.length, totalEdges: allEdges.length, expectedImports, parts: summary }, null, 2));
