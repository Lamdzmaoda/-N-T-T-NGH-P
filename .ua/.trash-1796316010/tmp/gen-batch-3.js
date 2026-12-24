// Generator for batch 3 output (Understand-Anything Phase 2)
const fs = require("fs");
const path = require("path");

const ROOT = "F:/DOANTOTNGHIEP";
const UA = ROOT + "/.ua";
const batches = JSON.parse(fs.readFileSync(UA + "/intermediate/batches.json", "utf8"));
const batch = batches.batches.find((b) => b.batchIndex === 3);
const importData = batch.batchImportData;

const F = {
  userTable: "Frontend/src/components/admin/content/UserTable.tsx",
  userDetail: "Frontend/src/components/admin/dialog/UserDetailDialog.tsx",
  userFilter: "Frontend/src/components/admin/sidebar/UserFilterBar.tsx",
  budgetCard: "Frontend/src/components/budget/content/BudgetCard.tsx",
  budgetManage: "Frontend/src/components/budget/dialog/BudgetManageDialog.tsx",
  notifDrop: "Frontend/src/components/layout/NotificationDropdown.tsx",
  badge: "Frontend/src/components/ui/badge.tsx",
  table: "Frontend/src/components/ui/table.tsx",
  axios: "Frontend/src/lib/axios.ts",
  adminPage: "Frontend/src/pages/Admin/AdminUserListPage.tsx",
  budgetsPage: "Frontend/src/pages/User/BudgetsPage.tsx",
  ws: "Frontend/src/services/WebSocketService.ts",
  adminSvc: "Frontend/src/services/adminService.ts",
  analyticsSvc: "Frontend/src/services/analyticsService.ts",
  authSvc: "Frontend/src/services/authService.ts",
  budgetSvc: "Frontend/src/services/budgetService.ts",
  debtSvc: "Frontend/src/services/debtService.ts",
  notifSvc: "Frontend/src/services/notificationService.ts",
  txnSvc: "Frontend/src/services/transactionService.ts",
  adminStore: "Frontend/src/stores/useAdminUserStore.ts",
  budgetStore: "Frontend/src/stores/useBudgetStore.ts",
  notifStore: "Frontend/src/stores/useNotificationStore.ts",
  typeUser: "Frontend/src/types/User.ts",
  typeAnalytics: "Frontend/src/types/analytics.ts",
  typeApi: "Frontend/src/types/api.ts",
  typeBudget: "Frontend/src/types/budget.ts",
  typeNotif: "Frontend/src/types/notification.ts",
  typeStore: "Frontend/src/types/store.ts",
};

const fileNodes = [
  {
    f: F.userTable,
    name: "UserTable.tsx",
    summary:
      "Bảng danh sách tài khoản cho khu vực quản trị: hiển thị avatar, email, vai trò và trạng thái dưới dạng Badge, kèm menu thao tác xem/sửa/khóa; nhận callback onViewUser, onEditUser từ trang cha.",
    tags: ["component", "admin", "data-table", "react"],
    complexity: "complex",
  },
  {
    f: F.userDetail,
    name: "UserDetailDialog.tsx",
    summary:
      "Hộp thoại chỉ đọc hiển thị hồ sơ chi tiết một tài khoản (họ tên, email, điện thoại, vai trò, trạng thái), điều khiển qua prop open và onOpenChange.",
    tags: ["component", "dialog", "admin", "detail-view"],
    complexity: "moderate",
  },
  {
    f: F.userFilter,
    name: "UserFilterBar.tsx",
    summary:
      "Thanh lọc danh sách người dùng theo từ khóa, vai trò và khoảng thời gian; ghi bộ lọc vào useAdminUserStore và kích hoạt tải lại dữ liệu phân trang.",
    tags: ["component", "filter", "admin", "form"],
    complexity: "moderate",
  },
  {
    f: F.budgetCard,
    name: "BudgetCard.tsx",
    summary:
      "Thẻ hiển thị tiến độ một hạn mức ngân sách theo danh mục: số đã chi so với hạn mức, thanh tiến trình theo barColor và dropdown thao tác quản lý.",
    tags: ["component", "budget", "progress", "card"],
    complexity: "moderate",
  },
  {
    f: F.budgetManage,
    name: "BudgetManageDialog.tsx",
    summary:
      "Hộp thoại xử lý nghiệp vụ hạn mức ngân sách (tạo, cập nhật, xóa) dùng MoneyInput cho số tiền, gọi budgetService và hiển thị lỗi qua getErrorMessage.",
    tags: ["component", "dialog", "budget", "form"],
    complexity: "moderate",
  },
  {
    f: F.notifDrop,
    name: "NotificationDropdown.tsx",
    summary:
      "Dropdown chuông thông báo trên header: tải danh sách khi mở, hiển thị badge số chưa đọc, đánh dấu đã đọc từng mục hoặc tất cả và điều hướng theo actionUrl.",
    tags: ["component", "notification", "realtime", "dropdown"],
    complexity: "complex",
  },
  {
    f: F.badge,
    name: "badge.tsx",
    summary:
      "Component Badge của shadcn/ui với các biến thể màu (default, secondary, destructive, outline) dùng để gắn nhãn trạng thái trong toàn ứng dụng.",
    tags: ["component", "ui", "design-system", "shadcn"],
    complexity: "simple",
  },
  {
    f: F.table,
    name: "table.tsx",
    summary:
      "Bộ primitive bảng của shadcn/ui (Table, TableHeader, TableBody, TableRow, TableHead, TableCell...) làm nền tảng cho mọi bảng dữ liệu trong ứng dụng.",
    tags: ["component", "ui", "design-system", "table"],
    complexity: "moderate",
    languageNotes:
      "Các component bảng chỉ là wrapper mỏng quanh thẻ HTML gốc, nhận className để tuỳ biến qua cn().",
  },
  {
    f: F.axios,
    name: "axios.ts",
    summary:
      "Axios instance dùng chung: chọn baseURL theo môi trường, đính kèm Bearer token lấy từ useAuthStore và tự động gọi /auth/refresh khi gặp 401/403 (tối đa 4 lần thử).",
    tags: ["http-client", "interceptor", "auth", "utility"],
    complexity: "moderate",
    languageNotes:
      "Đọc token qua useAuthStore.getState() trong interceptor để tránh phụ thuộc vòng vào React; nếu refresh thất bại thì clearState và chuyển hướng về /signin.",
  },
  {
    f: F.adminPage,
    name: "AdminUserListPage.tsx",
    summary:
      "Trang quản trị người dùng: ghép UserFilterBar, UserTable và các dialog tạo/sửa/chi tiết, quản lý state mở dialog và tải dữ liệu từ useAdminUserStore.",
    tags: ["page", "admin", "user-management", "react"],
    complexity: "moderate",
  },
  {
    f: F.budgetsPage,
    name: "BudgetsPage.tsx",
    summary:
      "Trang hạn mức ngân sách của người dùng: chọn tháng/năm, tải tiến độ qua useBudgetStore, dựng layout sidebar + header và lưới BudgetCard kèm dialog tạo hạn mức.",
    tags: ["page", "budget", "dashboard-layout", "react"],
    complexity: "complex",
  },
  {
    f: F.ws,
    name: "WebSocketService.ts",
    summary:
      "Singleton service quản lý kết nối STOMP qua SockJS: xác thực bằng Bearer token, lắng nghe kênh /user/queue/notifications, đẩy thông báo vào store, hiện toast và refresh tiến độ ngân sách.",
    tags: ["websocket", "realtime", "service", "singleton"],
    complexity: "moderate",
    languageNotes:
      "Cấu hình heartbeat 4 giây và reconnectDelay 5 giây; chống kết nối trùng bằng cách so sánh token hiện tại trước khi activate client mới.",
  },
  {
    f: F.adminSvc,
    name: "adminService.ts",
    summary:
      "Lớp gọi API quản trị người dùng: danh sách có lọc và phân trang, bật/tắt trạng thái, tạo, cập nhật và xóa tài khoản thông qua axios instance chung.",
    tags: ["service", "api-client", "admin", "user-management"],
    complexity: "moderate",
  },
  {
    f: F.analyticsSvc,
    name: "analyticsService.ts",
    summary:
      "Lớp gọi API thống kê: tổng quan dashboard theo tháng/năm, dòng tiền 12 tháng và tỷ trọng chi tiêu theo danh mục.",
    tags: ["service", "api-client", "analytics", "reporting"],
    complexity: "simple",
  },
  {
    f: F.authSvc,
    name: "authService.ts",
    summary:
      "Lớp gọi API xác thực: đăng ký, đăng nhập, đăng xuất, refresh token, xác thực OTP, OAuth2 Google, cập nhật hồ sơ, upload avatar và đổi mật khẩu.",
    tags: ["service", "api-client", "auth", "oauth2"],
    complexity: "moderate",
  },
  {
    f: F.budgetSvc,
    name: "budgetService.ts",
    summary:
      "Lớp gọi API hạn mức ngân sách: lấy tiến độ chi tiêu theo tháng/năm, tạo, cập nhật và xóa hạn mức.",
    tags: ["service", "api-client", "budget", "finance"],
    complexity: "simple",
  },
  {
    f: F.debtSvc,
    name: "debtService.ts",
    summary:
      "Lớp gọi API khoản vay/nợ (/debtLoan): liệt kê khoản nợ, tạo khoản vay, xem chi tiết kèm lịch sử trả nợ và ghi nhận thanh toán; các hàm nhận AbortSignal để huỷ request.",
    tags: ["service", "api-client", "debt", "finance"],
    complexity: "moderate",
    languageNotes:
      "File tự khai báo các kiểu DebtInput/Debt/Repayment/RepaymentInput ngay trong module thay vì đặt trong thư mục types.",
  },
  {
    f: F.notifSvc,
    name: "notificationService.ts",
    summary:
      "Lớp gọi API thông báo: lấy danh sách kèm số lượng chưa đọc, đánh dấu một thông báo hoặc toàn bộ là đã đọc.",
    tags: ["service", "api-client", "notification", "rest"],
    complexity: "simple",
  },
  {
    f: F.txnSvc,
    name: "transactionService.ts",
    summary:
      "Lớp gọi API giao dịch: giao dịch gần đây, danh sách có lọc và phân trang, tạo thu/chi, chuyển khoản, thùng rác (khôi phục/xóa vĩnh viễn), upload hoá đơn và xuất Excel.",
    tags: ["service", "api-client", "transaction", "export"],
    complexity: "moderate",
    languageNotes:
      "Xuất Excel dùng responseType blob rồi tạo object URL và thẻ <a> tạm để tải file về máy.",
  },
  {
    f: F.adminStore,
    name: "useAdminUserStore.ts",
    summary:
      "Zustand store quản lý bộ lọc và dữ liệu phân trang người dùng cho trang admin, kèm hành động bật/tắt trạng thái tài khoản và thông báo lỗi bằng toast.",
    tags: ["store", "zustand", "state-management", "admin"],
    complexity: "moderate",
  },
  {
    f: F.budgetStore,
    name: "useBudgetStore.ts",
    summary:
      "Zustand store giữ danh sách tiến độ ngân sách và các hành động tạo/xóa hạn mức, hiển thị phản hồi qua toast và getErrorMessage.",
    tags: ["store", "zustand", "state-management", "budget"],
    complexity: "simple",
  },
  {
    f: F.notifStore,
    name: "useNotificationStore.ts",
    summary:
      "Zustand store quản lý thông báo toàn cục: tải từ REST API, cập nhật optimistic khi đánh dấu đã đọc (có fallback tải lại) và chèn thông báo realtime từ WebSocket.",
    tags: ["store", "zustand", "notification", "realtime"],
    complexity: "moderate",
  },
  {
    f: F.typeUser,
    name: "User.ts",
    summary:
      "Định nghĩa kiểu dữ liệu người dùng và các payload liên quan: Role, User, SignUpRequest, PageResponse, AdminUserFilterParams, UserUpdateRequest, ChangePasswordRequest.",
    tags: ["type-definition", "data-model", "auth", "admin"],
    complexity: "moderate",
    languageNotes:
      "Một số trường giữ nguyên snake_case (full_name, create_at) vì backend trả về đúng tên đó.",
  },
  {
    f: F.typeAnalytics,
    name: "analytics.ts",
    summary:
      "Kiểu dữ liệu cho API thống kê: tổng quan dashboard (thu, chi, tiết kiệm, tốc độ tăng trưởng), dòng tiền theo tháng và tỷ trọng chi tiêu theo danh mục.",
    tags: ["type-definition", "data-model", "analytics", "dashboard"],
    complexity: "simple",
  },
  {
    f: F.typeApi,
    name: "api.ts",
    summary:
      "Định nghĩa ApiResponse<T> dùng chung cho mọi endpoint và bảng ERROR_MESSAGES ánh xạ mã lỗi backend (ErrorCode.java) sang thông điệp tiếng Việt thân thiện.",
    tags: ["type-definition", "error-handling", "api", "i18n"],
    complexity: "simple",
  },
  {
    f: F.typeBudget,
    name: "budget.ts",
    summary:
      "Kiểu dữ liệu hạn mức ngân sách: BudgetRequest để tạo/cập nhật và BudgetProgressResponse chứa số đã chi, hạn mức, phần trăm và màu thanh tiến trình.",
    tags: ["type-definition", "data-model", "budget", "finance"],
    complexity: "simple",
  },
  {
    f: F.typeNotif,
    name: "notification.ts",
    summary:
      "Kiểu dữ liệu thông báo: union NotificationType (cảnh báo/vượt ngân sách, lời mời, tin nhắn, hệ thống), NotificationResponse và NotificationListResponse.",
    tags: ["type-definition", "data-model", "notification", "realtime"],
    complexity: "simple",
  },
  {
    f: F.typeStore,
    name: "store.ts",
    summary:
      "Tập hợp interface state và action cho toàn bộ Zustand store (Auth, AdminUser, Wallet, Transaction, Category, Analytics, Budget, Notification, AI), tái sử dụng kiểu từ các module types khác.",
    tags: ["type-definition", "state-management", "contract", "zustand"],
    complexity: "moderate",
  },
];

// function / class sub-nodes
const subNodes = [
  {
    f: F.userTable,
    kind: "function",
    name: "UserTable",
    lineRange: [31, 254],
    summary:
      "Render bảng tài khoản với phân trang phía server, badge vai trò/trạng thái và menu thao tác; nhận onViewUser, onEditUser để mở dialog tương ứng.",
    tags: ["component", "admin", "data-table"],
    complexity: "complex",
    exported: true,
  },
  {
    f: F.userDetail,
    kind: "function",
    name: "UserDetailDialog",
    lineRange: [19, 112],
    summary:
      "Hộp thoại chỉ đọc trình bày hồ sơ người dùng (email, điện thoại, ngày sinh, vai trò, trạng thái) và đóng/mở qua prop open, onOpenChange.",
    tags: ["component", "dialog", "detail-view"],
    complexity: "moderate",
    exported: true,
  },
  {
    f: F.userFilter,
    kind: "function",
    name: "UserFilterBar",
    lineRange: [12, 101],
    summary:
      "Ô tìm kiếm, chọn vai trò và khoảng ngày; cập nhật bộ lọc vào useAdminUserStore, đặt lại bộ lọc và kích hoạt tải lại danh sách.",
    tags: ["component", "filter", "admin"],
    complexity: "moderate",
    exported: true,
  },
  {
    f: F.budgetCard,
    kind: "function",
    name: "BudgetCard",
    lineRange: [20, 85],
    summary:
      "Hiển thị tên danh mục kèm icon qua renderCategoryIcon, số tiền đã chi so với hạn mức, thanh tiến trình theo barColor và dropdown mở dialog quản lý.",
    tags: ["component", "budget", "progress"],
    complexity: "moderate",
    exported: true,
  },
  {
    f: F.budgetManage,
    kind: "function",
    name: "BudgetManageDialog",
    lineRange: [36, 123],
    summary:
      "Xử lý nghiệp vụ hạn mức theo prop action (create/update/delete): validate bằng MoneyInput, gọi budgetService rồi báo kết quả qua onSaved và getErrorMessage.",
    tags: ["component", "dialog", "budget"],
    complexity: "moderate",
    exported: true,
  },
  {
    f: F.notifDrop,
    kind: "function",
    name: "NotificationDropdown",
    lineRange: [21, 208],
    summary:
      "Nút chuông kèm dropdown thông báo: tải dữ liệu khi mở, đánh dấu đã đọc từng mục hoặc tất cả, hiển thị thời gian tương đối và điều hướng theo actionUrl.",
    tags: ["component", "notification", "dropdown"],
    complexity: "complex",
    exported: true,
  },
  {
    f: F.badge,
    kind: "function",
    name: "Badge",
    lineRange: [29, 49],
    summary:
      "Render một span mang class từ badgeVariants theo variant và cho phép thay thẻ gốc qua prop render (hỗ trợ Base UI).",
    tags: ["component", "ui", "design-system"],
    complexity: "simple",
    exported: true,
  },
  {
    f: F.table,
    kind: "function",
    name: "Table",
    lineRange: [4, 17],
    summary: "Wrapper thẻ <table> có container cuộn ngang, dùng làm gốc cho mọi bảng dữ liệu.",
    tags: ["component", "ui", "table"],
    complexity: "simple",
    exported: true,
  },
  {
    f: F.table,
    kind: "function",
    name: "TableHeader",
    lineRange: [19, 27],
    summary: "Wrapper thẻ <thead> giữ nguyên style header của bảng, hỗ trợ sticky khi cần.",
    tags: ["component", "ui", "table"],
    complexity: "simple",
    exported: true,
  },
  {
    f: F.table,
    kind: "function",
    name: "TableBody",
    lineRange: [29, 37],
    summary: "Wrapper thẻ <tbody> chứa các dòng dữ liệu của bảng.",
    tags: ["component", "ui", "table"],
    complexity: "simple",
    exported: true,
  },
  {
    f: F.table,
    kind: "function",
    name: "TableFooter",
    lineRange: [39, 50],
    summary: "Wrapper thẻ <tfoot> dùng cho dòng tổng cộng hoặc phân trang trong bảng.",
    tags: ["component", "ui", "table"],
    complexity: "simple",
    exported: true,
  },
  {
    f: F.table,
    kind: "function",
    name: "TableRow",
    lineRange: [52, 63],
    summary: "Wrapper thẻ <tr> có style hover và trạng thái selected cho từng dòng dữ liệu.",
    tags: ["component", "ui", "table"],
    complexity: "simple",
    exported: true,
  },
  {
    f: F.table,
    kind: "function",
    name: "TableHead",
    lineRange: [65, 76],
    summary: "Wrapper thẻ <th> cho ô tiêu đề cột của bảng.",
    tags: ["component", "ui", "table"],
    complexity: "simple",
    exported: true,
  },
  {
    f: F.table,
    kind: "function",
    name: "TableCell",
    lineRange: [78, 89],
    summary: "Wrapper thẻ <td> cho ô dữ liệu, giữ khoảng đệm và canh dọc chuẩn của design system.",
    tags: ["component", "ui", "table"],
    complexity: "simple",
    exported: true,
  },
  {
    f: F.table,
    kind: "function",
    name: "TableCaption",
    lineRange: [91, 102],
    summary: "Wrapper thẻ <caption> hiển thị chú thích mô tả nội dung bảng.",
    tags: ["component", "ui", "table"],
    complexity: "simple",
    exported: true,
  },
  {
    f: F.adminPage,
    kind: "function",
    name: "AdminUserListPage",
    lineRange: [12, 61],
    summary:
      "Trang quản trị người dùng: quản lý state mở các dialog tạo/sửa/chi tiết, tải danh sách từ store và ghép bộ lọc với bảng.",
    tags: ["page", "admin", "react"],
    complexity: "moderate",
    exported: true,
  },
  {
    f: F.budgetsPage,
    kind: "function",
    name: "BudgetsPage",
    lineRange: [20, 202],
    summary:
      "Trang hạn mức ngân sách: chọn tháng/năm, gọi useBudgetStore.fetchBudgetProgress, dựng layout sidebar + DashboardHeader và lưới thẻ ngân sách kèm dialog tạo.",
    tags: ["page", "budget", "dashboard-layout"],
    complexity: "complex",
    exported: true,
  },
  {
    f: F.ws,
    kind: "class",
    name: "WebSocketService",
    lineRange: [17, 128],
    summary:
      "Quản lý vòng đời kết nối STOMP: connect() chống kết nối trùng theo token, subscribe kênh thông báo cá nhân rồi cập nhật store, phát toast và làm mới tiến độ ngân sách; disconnect() đóng kết nối an toàn.",
    tags: ["websocket", "realtime", "singleton"],
    complexity: "moderate",
  },
  {
    f: F.txnSvc,
    kind: "function",
    name: "buildFilterQuery",
    lineRange: [7, 21],
    summary:
      "Chuyển TransactionFilterParams thành query string cho API giao dịch (ví, danh mục, loại, khoảng ngày, khoảng tiền, từ khóa, phân trang), bỏ qua tham số rỗng.",
    tags: ["utility", "query-builder", "transaction"],
    complexity: "simple",
    exported: false,
  },
];

const nodes = [];
for (const fn of fileNodes) {
  nodes.push({
    id: "file:" + fn.f,
    type: "file",
    name: fn.name,
    filePath: fn.f,
    summary: fn.summary,
    tags: fn.tags,
    complexity: fn.complexity,
    ...(fn.languageNotes ? { languageNotes: fn.languageNotes } : {}),
  });
}
for (const sn of subNodes) {
  const id =
    (sn.kind === "function" ? "function:" : "class:") + sn.f + ":" + sn.name;
  const node = {
    id,
    type: sn.kind,
    name: sn.name,
    filePath: sn.f,
    lineRange: sn.lineRange,
    summary: sn.summary,
    tags: sn.tags,
    complexity: sn.complexity,
  };
  if (sn.kind === "class" && sn.languageNotes) node.languageNotes = sn.languageNotes;
  nodes.push(node);
}

const edges = [];
// imports: 1:1 from batchImportData
let importsEmitted = 0;
for (const key of Object.keys(importData)) {
  for (const target of importData[key]) {
    edges.push({
      source: "file:" + key,
      target: "file:" + target,
      type: "imports",
      direction: "forward",
      weight: 0.7,
    });
    importsEmitted++;
  }
}
// contains + exports
let containsEmitted = 0;
let exportsEmitted = 0;
for (const sn of subNodes) {
  const id = (sn.kind === "function" ? "function:" : "class:") + sn.f + ":" + sn.name;
  edges.push({
    source: "file:" + sn.f,
    target: id,
    type: "contains",
    direction: "forward",
    weight: 1.0,
  });
  containsEmitted++;
  if (sn.exported) {
    edges.push({
      source: "file:" + sn.f,
      target: id,
      type: "exports",
      direction: "forward",
      weight: 0.8,
    });
    exportsEmitted++;
  }
}

// semantic extra edges
const extra = [
  {
    source: "function:" + F.budgetCard + ":BudgetCard",
    target: "function:Frontend/src/components/admin/content/CategoryTable.tsx:renderCategoryIcon",
    type: "calls",
    direction: "forward",
    weight: 0.8,
  },
  {
    source: "file:" + F.userFilter,
    target: "file:" + F.adminStore,
    type: "depends_on",
    direction: "forward",
    weight: 0.6,
  },
  {
    source: "file:" + F.notifDrop,
    target: "file:" + F.notifStore,
    type: "depends_on",
    direction: "forward",
    weight: 0.6,
  },
  {
    source: "file:" + F.ws,
    target: "file:" + F.notifStore,
    type: "depends_on",
    direction: "forward",
    weight: 0.6,
  },
  {
    source: "file:" + F.ws,
    target: "file:" + F.budgetStore,
    type: "depends_on",
    direction: "forward",
    weight: 0.6,
  },
  {
    source: "file:" + F.adminStore,
    target: "file:" + F.adminSvc,
    type: "depends_on",
    direction: "forward",
    weight: 0.6,
  },
  {
    source: "file:" + F.budgetStore,
    target: "file:" + F.budgetSvc,
    type: "depends_on",
    direction: "forward",
    weight: 0.6,
  },
  {
    source: "file:" + F.notifStore,
    target: "file:" + F.notifSvc,
    type: "depends_on",
    direction: "forward",
    weight: 0.6,
  },
];
for (const e of extra) {
  if (e.source !== e.target) {
    edges.push(e);
  }
}

// dedupe
const seen = new Set();
const dedupEdges = [];
for (const e of edges) {
  const k = e.source + "|" + e.target + "|" + e.type;
  if (seen.has(k)) continue;
  seen.add(k);
  dedupEdges.push(e);
}

// partition
const sortedFiles = fileNodes.map((x) => x.f).sort();
const parts = 2;
const chunkSize = Math.ceil(sortedFiles.length / parts);
const groups = [];
for (let i = 0; i < sortedFiles.length; i += chunkSize) {
  groups.push(new Set(sortedFiles.slice(i, i + chunkSize)));
}

const nodeById = new Map(nodes.map((n) => [n.id, n]));
const fileOfNode = (id) => {
  const n = nodeById.get(id);
  if (n) return n.filePath;
  return null;
};

groups.forEach((group, idx) => {
  const partNodes = nodes.filter((n) => group.has(n.filePath));
  const partNodeIds = new Set(partNodes.map((n) => n.id));
  const partEdges = dedupEdges.filter((e) => {
    const fp = fileOfNode(e.source) || (e.source.startsWith("file:") ? e.source.slice(5) : null);
    return fp && group.has(fp);
  });
  const out = {
    nodes: partNodes,
    edges: partEdges,
  };
  const file = UA + "/intermediate/batch-3-part-" + (idx + 1) + ".json";
  fs.writeFileSync(file, JSON.stringify(out, null, 2));
  console.log(
    "part " + (idx + 1) + " -> " + file + " nodes=" + partNodes.length + " edges=" + partEdges.length,
  );
});

console.log("---- totals ----");
console.log("files:", fileNodes.length, "subNodes:", subNodes.length, "nodes:", nodes.length);
console.log("imports:", importsEmitted, "contains:", containsEmitted, "exports:", exportsEmitted, "extra:", extra.length);
console.log("edges(unique):", dedupEdges.length);
