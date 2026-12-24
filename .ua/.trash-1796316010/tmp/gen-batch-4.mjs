import fs from 'node:fs';

const ROOT = 'F:/DOANTOTNGHIEP';
const batches = JSON.parse(fs.readFileSync(`${ROOT}/.ua/intermediate/batches.json`, 'utf8'));
const batch = batches.batches.find((b) => b.batchIndex === 4);
const importData = batch.batchImportData;

const B = 'Backend/src/main/java/org/example/backend';

const nodes = [];
const edges = [];

const file = (path, summary, tags, complexity, languageNotes) => {
  const n = {
    id: `file:${path}`,
    type: 'file',
    name: path.split('/').pop(),
    filePath: path,
    summary,
    tags,
    complexity,
  };
  if (languageNotes) n.languageNotes = languageNotes;
  nodes.push(n);
};
const klass = (path, name, lineRange, summary, tags, complexity, languageNotes) => {
  const n = {
    id: `class:${path}:${name}`,
    type: 'class',
    name,
    filePath: path,
    lineRange,
    summary,
    tags,
    complexity,
  };
  if (languageNotes) n.languageNotes = languageNotes;
  nodes.push(n);
};
const fn = (path, name, lineRange, summary, tags, complexity) => {
  nodes.push({
    id: `function:${path}:${name}`,
    type: 'function',
    name,
    filePath: path,
    lineRange,
    summary,
    tags,
    complexity,
  });
};

// ---------------------------------------------------------------- file nodes
const F = {
  jwtEntry: `${B}/configuration/JwtAuthenticationEntryPoint.java`,
  analyticsCtl: `${B}/controller/analytics/AnalyticsController.java`,
  debtCtl: `${B}/controller/debt/DebtLoanController.java`,
  savingCtl: `${B}/controller/saving/SavingGoalController.java`,
  txCtl: `${B}/controller/transaction/TransactionController.java`,
  walletCtl: `${B}/controller/wallet/WalletController.java`,
  apiResponse: `${B}/dto/ApiResponse.java`,
  debtLoanReq: `${B}/dto/request/debt/DebtLoanRequest.java`,
  debtLoanUpdateReq: `${B}/dto/request/debt/DebtLoanUpdateRequest.java`,
  debtRepayReq: `${B}/dto/request/debt/DebtRepaymentRequest.java`,
  txFilterReq: `${B}/dto/request/transaction/TransactionFilterRequest.java`,
  txReq: `${B}/dto/request/transaction/TransactionRequest.java`,
  walletCreateReq: `${B}/dto/request/wallet/WalletCreationRequest.java`,
  walletUpdateReq: `${B}/dto/request/wallet/WalletUpdateRequest.java`,
  txDraft: `${B}/dto/response/ai/TransactionDraftDto.java`,
  cashFlow: `${B}/dto/response/analytics/CashFlowResponse.java`,
  catExpense: `${B}/dto/response/analytics/CategoryExpenseResponse.java`,
  dashSummary: `${B}/dto/response/analytics/DashboardSummaryResponse.java`,
  debtDetail: `${B}/dto/response/debt/DebtLoanDetailResponse.java`,
  debtResp: `${B}/dto/response/debt/DebtLoanResponse.java`,
  debtSummary: `${B}/dto/response/debt/DebtLoanSummaryResponse.java`,
  debtRepayResp: `${B}/dto/response/debt/DebtRepaymentResponse.java`,
  savingResp: `${B}/dto/response/saving/SavingGoalResponse.java`,
  txResp: `${B}/dto/response/transcation/TransactionResponse.java`,
  totalBalance: `${B}/dto/response/wallet/TotalBalanceResponse.java`,
  walletResp: `${B}/dto/response/wallet/WalletResponse.java`,
  savingEntity: `${B}/entity/SavingGoal.java`,
};

file(F.jwtEntry,
  'Cấu phần bảo mật của Spring Security: trả về body JSON chuẩn hóa (ApiResponse với ErrorCode.UNAUTHENTICATED) khi request thiếu hoặc sai JWT thay vì trang lỗi mặc định.',
  ['security', 'authentication', 'entry-point', 'error-handling', 'jwt'], 'simple',
  'Ghi JSON trực tiếp ra HttpServletResponse bằng Jackson ObjectMapper thay vì đi qua message converter.');

file(F.analyticsCtl,
  'REST controller gốc `/analytics` cung cấp API tổng quan dashboard, dòng tiền theo năm và chi tiêu theo danh mục; tự động điền tháng/năm hiện tại khi client bỏ trống tham số.',
  ['api-handler', 'analytics', 'dashboard', 'rest-controller', 'reporting'], 'moderate',
  'Dùng Lombok @RequiredArgsConstructor + @FieldDefaults(makeFinal = true) để inject service qua constructor.');

file(F.debtCtl,
  'REST controller gốc `/debtLoan` quản lý khoản vay và hạn mức tín dụng: tạo mới, xem tổng quan nợ, liệt kê có lọc, xem chi tiết kèm VietQR, ghi nhận trả gốc/lãi và xóa mềm.',
  ['api-handler', 'debt-management', 'credit-line', 'rest-controller', 'vietqr'], 'moderate',
  'Endpoint được tài liệu hóa bằng @Tag/@Operation của springdoc-openapi (Swagger UI).');

file(F.savingCtl,
  'REST controller gốc `/savings-goals` quản lý mục tiêu tiết kiệm kiểu "heo đất": tạo mục tiêu kèm ví SAVING, nạp/rút tiền, hiện thực hóa mục tiêu và xóa kèm hoàn trả số dư.',
  ['api-handler', 'saving-goal', 'rest-controller', 'personal-finance', 'transfer'], 'moderate',
  'Import wildcard `dto.request.saving.*` cho các request con (tạo, cập nhật, nạp, rút, fulfill).');

file(F.txCtl,
  'REST controller gốc `/transactions` xử lý giao dịch thu/chi, chuyển tiền giữa ví, danh sách phân trang kèm bộ lọc đa tiêu chí, thùng rác (khôi phục/xóa vĩnh viễn) và xuất Excel.',
  ['api-handler', 'transaction', 'pagination', 'excel-export', 'rest-controller'], 'moderate',
  'Dùng @PageableDefault(size = 10, sort = "transactionDate") để chuẩn hóa phân trang server-side.');

file(F.walletCtl,
  'REST controller gốc `/wallets` quản lý ví và tài sản: tạo, sửa, xóa mềm, khôi phục, bật/tắt tính vào tổng tài sản, xóa vĩnh viễn và tổng hợp tổng số dư.',
  ['api-handler', 'wallet', 'rest-controller', 'soft-delete', 'asset-management'], 'moderate');

file(F.apiResponse,
  'Lớp vỏ phản hồi chuẩn dùng chung cho toàn bộ API, đóng gói code/message/result; nhờ @JsonInclude(NON_NULL) các trường rỗng bị lược bỏ khỏi payload.',
  ['data-model', 'api-response', 'generic', 'dto', 'serialization'], 'simple',
  'Generic class kết hợp Lombok @Data/@Builder/@AllArgsConstructor và @JsonInclude của Jackson.');

file(F.debtLoanReq,
  'DTO tạo khoản vay hoặc hạn mức tín dụng, ràng buộc đầy đủ bằng Bean Validation: tên, bên cho vay, loại, số tiền gốc, dư nợ ban đầu, lãi suất, ngày đáo hạn và thông tin ngân hàng.',
  ['dto', 'validation', 'request', 'debt-management'], 'simple');

file(F.debtLoanUpdateReq,
  'DTO cập nhật khoản vay dạng partial: cho phép chỉnh tên, bên cho vay, hạn mức, lãi suất, ngày đáo hạn và thông tin ngân hàng, chỉ ràng buộc khi trường được truyền.',
  ['dto', 'validation', 'request', 'partial-update', 'debt-management'], 'simple');

file(F.debtRepayReq,
  'DTO ghi nhận trả nợ, tách riêng tiền trả gốc và trả lãi, bắt buộc chọn ví thanh toán (paymentWalletId).',
  ['dto', 'request', 'debt-repayment', 'validation'], 'simple');

file(F.txFilterReq,
  'DTO bộ lọc giao dịch đa tiêu chí (ví, danh mục, loại, khoảng ngày, khoảng tiền, từ khóa), được bind tự động qua @ModelAttribute cho cả API danh sách và API xuất Excel.',
  ['dto', 'filtering', 'request', 'query-params', 'transaction'], 'simple',
  '@DateTimeFormat(iso = DATE) để bind tham số ngày dạng yyyy-MM-dd từ query string.');

file(F.txReq,
  'DTO tạo giao dịch thu/chi với validation ví, danh mục, số tiền dương và loại giao dịch; message lỗi dùng mã key (AMOUNT_REQUIRED...) để frontend tự dịch.',
  ['dto', 'validation', 'request', 'transaction'], 'simple',
  'Message của @NotBlank/@DecimalMin là mã lỗi i18n (ví dụ WALLET_REQUIRED) thay vì câu tiếng Việt.');

file(F.walletCreateReq,
  'DTO tạo ví mới gồm tên, loại ví, số dư ban đầu (không âm) và cờ includeInTotal quyết định ví có được cộng vào tổng tài sản hay không.',
  ['dto', 'validation', 'request', 'wallet'], 'simple');

file(F.walletUpdateReq,
  'DTO cập nhật ví: tên (bắt buộc, tối đa 100 ký tự), loại ví và cờ tính vào tổng tài sản.',
  ['dto', 'validation', 'request', 'wallet'], 'simple');

file(F.txDraft,
  'DTO bản nháp giao dịch do AI trích xuất từ câu lệnh ngôn ngữ tự nhiên, kèm cờ sufficientBalance và warningMessage để frontend cảnh báo trước khi người dùng xác nhận.',
  ['dto', 'ai', 'draft', 'response', 'transaction'], 'simple');

file(F.cashFlow,
  'DTO một điểm dữ liệu dòng tiền theo tháng: nhãn tháng, giá trị tháng, tổng thu và tổng chi — dùng vẽ biểu đồ cột trên dashboard.',
  ['dto', 'analytics', 'cash-flow', 'response'], 'simple');

file(F.catExpense,
  'DTO thống kê chi tiêu theo danh mục: id/tên/màu/icon danh mục, tổng số tiền và tỷ lệ phần trăm trên tổng chi tiêu kỳ báo cáo.',
  ['dto', 'analytics', 'category', 'response'], 'simple');

file(F.dashSummary,
  'DTO tổng quan dashboard: tổng thu, tổng chi, tiền tiết kiệm và tỷ lệ tăng trưởng thu/chi/tài sản ròng so với tháng trước.',
  ['dto', 'analytics', 'dashboard', 'response'], 'simple');

file(F.debtDetail,
  'DTO chi tiết một khoản vay: thông tin khoản vay, danh sách lịch sử trả nợ và URL VietQR để thanh toán nhanh.',
  ['dto', 'debt-management', 'detail', 'response', 'vietqr'], 'simple');

file(F.debtResp,
  'DTO đầy đủ của khoản vay/hạn mức tín dụng: dư nợ, hạn mức khả dụng, lãi dự kiến mỗi tháng, trạng thái, cờ quá hạn và thông tin ngân hàng để sinh VietQR.',
  ['dto', 'debt-management', 'response', 'credit-line'], 'moderate',
  '@JsonInclude(NON_NULL) để ẩn các trường không áp dụng cho từng loại khoản vay.');

file(F.debtSummary,
  'DTO tổng quan nợ: tổng dư nợ, tổng gốc/hạn mức, tổng hạn mức khả dụng, lãi dự kiến hàng tháng và số khoản đang hoạt động/quá hạn.',
  ['dto', 'debt-management', 'summary', 'response'], 'simple');

file(F.debtRepayResp,
  'DTO kết quả một lần trả nợ: tiền gốc, tiền lãi, tổng đã trả, dư nợ và hạn mức còn lại sau giao dịch, kèm ví thanh toán và phương thức.',
  ['dto', 'debt-repayment', 'response', 'audit'], 'simple');

file(F.savingResp,
  'DTO mục tiêu tiết kiệm trả về client, kèm các trường tính sẵn (progressPercentage, remainingAmount, daysRemaining, isCompleted) để frontend hiển thị thanh tiến độ.',
  ['dto', 'saving-goal', 'response', 'computed-fields'], 'simple');

file(F.txResp,
  'DTO giao dịch trả về client: ví nguồn và ví đích (khi TRANSFER), danh mục kèm màu/icon, số tiền, loại, số dư sau giao dịch và ảnh đính kèm.',
  ['dto', 'transaction', 'response', 'serialization'], 'simple',
  'Tên package `transcation` bị đánh vần sai trong mã nguồn nhưng được giữ nguyên để không phá vỡ import.');

file(F.totalBalance,
  'DTO tổng tài sản: tổng số dư của các ví có includeInTotal = true, đơn vị tiền tệ và số lượng ví đang hoạt động.',
  ['dto', 'wallet', 'total-balance', 'response'], 'simple');

file(F.walletResp,
  'DTO thông tin ví trả về client: tên, số dư, tiền tệ, loại ví, cờ includeInTotal và thời điểm tạo.',
  ['dto', 'wallet', 'response'], 'simple');

file(F.savingEntity,
  'Entity JPA ánh xạ bảng `saving_goals`: liên kết nhiều-1 tới User (multi-tenancy), 1-1 tới Wallet chuyên dụng loại SAVING, số tiền đích, hạn định, màu/icon và cơ chế xóa mềm.',
  ['data-model', 'entity', 'jpa', 'saving-goal', 'soft-delete'], 'moderate',
  '@Builder.Default giữ giá trị mặc định (color, icon, status, isDeleted) khi khởi tạo qua Lombok builder.');

// --------------------------------------------------------------- class nodes
klass(F.jwtEntry, 'JwtAuthenticationEntryPoint', [15, 35],
  'Chặn mọi request chưa xác thực và ghi phản hồi JSON lỗi UNAUTHENTICATED với HTTP status tương ứng ra response.',
  ['security', 'authentication', 'entry-point', 'error-handling'], 'simple');

klass(F.analyticsCtl, 'AnalyticsController', [21, 78],
  'Nhóm endpoint thống kê: dashboard-summary, cash-flow và category-expenses, chịu trách nhiệm chuẩn hóa tham số thời gian trước khi gọi AnalyticsService.',
  ['api-handler', 'analytics', 'rest-controller', 'controller'], 'moderate');

klass(F.debtCtl, 'DebtLoanController', [25, 109],
  'Nhóm endpoint quản lý khoản vay và hạn mức tín dụng, ủy quyền toàn bộ nghiệp vụ (dư nợ, lãi, VietQR, trả nợ) cho DebtLoanService.',
  ['api-handler', 'debt-management', 'rest-controller', 'controller'], 'moderate');

klass(F.savingCtl, 'SavingGoalController', [15, 99],
  'Nhóm endpoint mục tiêu tiết kiệm: tạo, xem, cập nhật, nạp/rút tiền, fulfill và xóa, ủy quyền cho SavingGoalService.',
  ['api-handler', 'saving-goal', 'rest-controller', 'controller'], 'moderate');

klass(F.txCtl, 'TransactionController', [25, 116],
  'Nhóm endpoint giao dịch: tạo thu/chi, chuyển tiền, cập nhật, thùng rác và xuất Excel; là điểm vào duy nhất của module transaction.',
  ['api-handler', 'transaction', 'rest-controller', 'controller'], 'moderate');

klass(F.walletCtl, 'WalletController', [21, 118],
  'Nhóm endpoint ví và tài sản: CRUD, khôi phục, bật/tắt tính vào tổng tài sản và tổng hợp tổng số dư, ủy quyền cho WalletService.',
  ['api-handler', 'wallet', 'rest-controller', 'controller'], 'moderate');

klass(F.apiResponse, 'ApiResponse', [8, 48],
  'Kiểu generic bọc mọi phản hồi REST với code mặc định 2000, message tùy chọn và result; getter/setter viết tay song song với Lombok.',
  ['data-model', 'api-response', 'generic', 'dto'], 'simple',
  'Khai báo getter/setter thủ công dù đã có @Data — dấu vết của việc tinh chỉnh sau khi sinh mã.');

klass(F.savingEntity, 'SavingGoal', [13, 65],
  'Mô hình dữ liệu mục tiêu tiết kiệm gắn với người dùng và một ví SAVING riêng, hỗ trợ xóa mềm và timestamp tự động của Hibernate.',
  ['data-model', 'entity', 'jpa', 'soft-delete'], 'moderate');

// ------------------------------------------------------------ function nodes
fn(F.jwtEntry, 'commence', [17, 34],
  'Xử lý sự kiện xác thực thất bại: set HTTP status từ ErrorCode.UNAUTHENTICATED, dựng ApiResponse và ghi JSON trực tiếp ra response.',
  ['error-handling', 'authentication', 'response-writing'], 'simple');

fn(F.analyticsCtl, 'getDashboardSummary', [37, 49],
  'Trả về tổng quan dashboard theo tháng/năm, tự động dùng tháng và năm hiện tại khi client không truyền tham số.',
  ['endpoint', 'analytics', 'dashboard', 'date-defaulting'], 'simple');

fn(F.analyticsCtl, 'getCategoryExpenses', [60, 77],
  'Thống kê chi tiêu theo danh mục cho ngày/tháng/năm; nếu không có tham số nào thì mặc định lấy tháng hiện tại.',
  ['endpoint', 'analytics', 'category', 'date-defaulting'], 'simple');

fn(F.debtCtl, 'createDebtLoan', [34, 43],
  'Tạo khoản vay hoặc hạn mức tín dụng mới cho người dùng hiện tại, trả về 201 kèm DTO kết quả.',
  ['endpoint', 'debt-management', 'create'], 'simple');

fn(F.debtCtl, 'getMyDebtLoans', [54, 64],
  'Liệt kê khoản vay của người dùng với bộ lọc tùy chọn theo loại, trạng thái và từ khóa tìm kiếm.',
  ['endpoint', 'debt-management', 'filtering'], 'simple');

fn(F.debtCtl, 'updateDebtLoan', [75, 85],
  'Cập nhật thông tin khoản vay (hạn mức, lãi suất, ngày đáo hạn, VietQR) theo id rồi trả về DTO sau cập nhật.',
  ['endpoint', 'debt-management', 'update'], 'simple');

fn(F.debtCtl, 'recordRepayment', [87, 98],
  'Ghi nhận một lần trả nợ tách gốc và lãi, trả về 201 kèm dư nợ còn lại sau giao dịch.',
  ['endpoint', 'debt-repayment', 'create'], 'simple');

fn(F.savingCtl, 'updateGoal', [49, 58],
  'Cập nhật mục tiêu tiết kiệm (tên, số tiền đích, hạn định, màu/icon) và đồng bộ tên ví SAVING liên kết.',
  ['endpoint', 'saving-goal', 'update'], 'simple');

fn(F.savingCtl, 'depositMoney', [59, 68],
  'Nạp tiền vào "heo đất": trừ ví nguồn, cộng ví tiết kiệm và trả về mục tiêu với tiến độ mới.',
  ['endpoint', 'saving-goal', 'deposit', 'transfer'], 'simple');

fn(F.savingCtl, 'withdrawMoney', [69, 78],
  'Rút tiền từ ví tiết kiệm về ví chi tiêu do client chỉ định.',
  ['endpoint', 'saving-goal', 'withdraw', 'transfer'], 'simple');

fn(F.savingCtl, 'fulfillGoal', [79, 88],
  'Hiện thực hóa mục tiêu (mua sắm): tiêu hết số dư ví tiết kiệm và ghi nhận giao dịch EXPENSE thật vào báo cáo.',
  ['endpoint', 'saving-goal', 'fulfill', 'expense'], 'simple');

fn(F.savingCtl, 'deleteGoal', [89, 98],
  'Xóa mục tiêu tiết kiệm; nhận destinationWalletId tùy chọn để hoàn trả số dư còn lại trước khi xóa.',
  ['endpoint', 'saving-goal', 'delete', 'refund'], 'simple');

fn(F.txCtl, 'getTransactions', [95, 105],
  'Trả về trang giao dịch theo bộ lọc đa tiêu chí, mặc định 10 phần tử sắp xếp giảm dần theo ngày giao dịch.',
  ['endpoint', 'transaction', 'pagination', 'filtering'], 'simple');

fn(F.txCtl, 'exportToExcel', [106, 115],
  'Sinh file .xlsx từ danh sách giao dịch (áp dụng cùng bộ lọc) và trả về dưới dạng attachment để tải xuống.',
  ['endpoint', 'excel-export', 'binary-response', 'transaction'], 'simple');

fn(F.walletCtl, 'createWallet', [29, 38],
  'Tạo ví mới cho người dùng (tiền mặt, ngân hàng, ví điện tử...) và trả về 201 kèm DTO ví.',
  ['endpoint', 'wallet', 'create'], 'simple');

fn(F.walletCtl, 'updateWallet', [80, 90],
  'Cập nhật tên, loại ví hoặc cờ tính vào tổng tài sản của một ví theo id.',
  ['endpoint', 'wallet', 'update'], 'simple');

// ---------------------------------------------------------------- edge: imports
let importEdgeCount = 0;
for (const [src, targets] of Object.entries(importData)) {
  for (const tgt of targets) {
    edges.push({ source: `file:${src}`, target: `file:${tgt}`, type: 'imports', direction: 'forward', weight: 0.7 });
    importEdgeCount += 1;
  }
}

// --------------------------------------------------------------- edge: contains
const classOwner = new Map();
const fnOwner = new Map();
for (const n of nodes) {
  if (n.type === 'class') classOwner.set(n.filePath, [...(classOwner.get(n.filePath) || []), n.id]);
  if (n.type === 'function') fnOwner.set(n.filePath, [...(fnOwner.get(n.filePath) || []), n.id]);
}
for (const [path, ids] of [...classOwner, ...fnOwner]) {
  for (const id of ids) {
    edges.push({ source: `file:${path}`, target: id, type: 'contains', direction: 'forward', weight: 1.0 });
  }
}

// ---------------------------------------------------------------- edge: exports
for (const [path, ids] of classOwner) {
  for (const id of ids) {
    edges.push({ source: `file:${path}`, target: id, type: 'exports', direction: 'forward', weight: 0.8 });
  }
}

// ------------------------------------------------------------------ edge: calls
const svc = {
  analytics: `${B}/service/analytics/AnalyticsService.java`,
  debt: `${B}/service/debt/DebtLoanService.java`,
  saving: `${B}/service/saving/SavingGoalService.java`,
  tx: `${B}/service/transaction/TransactionService.java`,
  wallet: `${B}/service/wallet/WalletService.java`,
};
const callMap = [
  [F.analyticsCtl, 'AnalyticsController', svc.analytics, ['getDashboardSummary', 'getCashFlow', 'getCategoryExpenses']],
  [F.debtCtl, 'DebtLoanController', svc.debt, ['createDebtLoan', 'getSummary', 'getMyDebtLoans', 'getDebtLoanDetail', 'updateDebtLoan', 'recordRepayment', 'deleteDebtLoan']],
  [F.savingCtl, 'SavingGoalController', svc.saving, ['createGoal', 'getMyGoals', 'getGoalById', 'updateGoal', 'depositMoney', 'withdrawMoney', 'fulfillGoal', 'deleteGoal']],
  [F.txCtl, 'TransactionController', svc.tx, ['createTransaction', 'transferMoney', 'updateTransaction', 'updateTransfer', 'getRecentTransaction', 'deleteTransaction', 'getTrashTransactions', 'restoreTransaction', 'permanentDeleteTransaction', 'getTransactionsWithFilter', 'exportTransactionsToExcel']],
  [F.walletCtl, 'WalletController', svc.wallet, ['createWallet', 'getMyWallets', 'getMyWalletsOfType', 'getWalletById', 'updateWallet', 'transferState', 'deleteWallet', 'getTotalBalance', 'restoreWallet', 'permanentDeleteWallet']],
];
let callEdgeCount = 0;
for (const [srcPath, srcClass, svcPath, methods] of callMap) {
  for (const m of methods) {
    edges.push({
      source: `class:${srcPath}:${srcClass}`,
      target: `function:${svcPath}:${m}`,
      type: 'calls',
      direction: 'forward',
      weight: 0.8,
    });
    callEdgeCount += 1;
  }
}

// ------------------------------------------------------------------- validate
const ids = new Set(nodes.map((n) => n.id));
if (ids.size !== nodes.length) throw new Error('duplicate node ids');
for (const e of edges) {
  if (e.source === e.target) throw new Error(`self edge: ${e.source}`);
}
const dangling = edges.filter((e) => !ids.has(e.source));

console.log(JSON.stringify({
  nodes: nodes.length,
  edges: edges.length,
  files: Object.keys(importData).length,
  importEdges: importEdgeCount,
  contains: nodes.filter((n) => n.type === 'class' || n.type === 'function').length,
  exports: nodes.filter((n) => n.type === 'class').length,
  calls: callEdgeCount,
  sourceNotInBatch: dangling.length,
}, null, 2));

fs.writeFileSync(`${ROOT}/.ua/intermediate/batch-4.json`, JSON.stringify({ nodes, edges }, null, 2) + '\n');
