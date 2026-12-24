import fs from 'node:fs';

const PROJECT_ROOT = 'F:/DOANTOTNGHIEP';
const INPUT = JSON.parse(fs.readFileSync(`${PROJECT_ROOT}/.ua/tmp/ua-file-analyzer-input-5.json`, 'utf8'));
const importData = INPUT.batchImportData;

const BASE = 'Backend/src/main/java/org/example/backend/';

/** per-file semantic data */
const FILES = {
  'entity/Transaction.java': {
    summary: 'Entity JPA ánh xạ bảng transactions, lưu mọi giao dịch Thu/Chi/Chuyển khoản với quan hệ tới user, ví nguồn, ví đích và danh mục, kèm balanceAfter phục vụ audit và vẽ biểu đồ; hỗ trợ xóa mềm bằng isDeleted/deletedAt.',
    tags: ['data-model', 'jpa-entity', 'transaction', 'soft-delete', 'audit-trail'],
    complexity: 'moderate',
    languageNotes: 'Dùng Lombok @FieldDefaults(PRIVATE) + @Builder.Default để gán mặc định cho cột isDeleted; quan hệ @ManyToOne LAZY và @CreationTimestamp/@UpdateTimestamp của Hibernate.',
    classes: [
      {
        name: 'Transaction', lineRange: [12, 71],
        summary: 'Thực thể giao dịch: ví chính luôn có (ví trừ tiền khi Chi hoặc ví nguồn khi Chuyển khoản), destinationWallet chỉ dùng cho TRANSFER, category nullable cho chuyển khoản, số tiền precision 19/scale 4.',
        tags: ['data-model', 'jpa-entity', 'transaction', 'multi-tenancy', 'soft-delete'],
        complexity: 'moderate',
      },
    ],
    functions: [],
  },
  'entity/Wallet.java': {
    summary: 'Entity JPA của ví tiền (bảng Wallet) giữ số dư BigDecimal chuẩn 19/4, loại ví, cờ includeInTotal và isActive; đóng gói hai hành vi nghiệp vụ debit/credit để mọi thay đổi số dư đều được kiểm tra hợp lệ.',
    tags: ['data-model', 'jpa-entity', 'wallet', 'domain-method', 'soft-delete'],
    complexity: 'moderate',
    languageNotes: 'Đặt logic biến động số dư ngay trong entity (rich domain model) thay vì để tầng service tự cộng trừ.',
    classes: [
      {
        name: 'Wallet', lineRange: [16, 74],
        summary: 'Thực thể ví với balance mặc định 0, currency cố định VND, type (CASH/BANK/E_WALLET/CREDIT/SAVING) và cờ includeInTotal quyết định ví có được cộng vào tổng tài sản hay không.',
        tags: ['data-model', 'jpa-entity', 'wallet', 'balance'],
        complexity: 'moderate',
      },
    ],
    functions: [
      {
        name: 'debit', lineRange: [58, 66],
        summary: 'Trừ số dư ví sau khi kiểm tra số tiền phải dương và số dư đủ; ném AppException với AMOUNT_MUST_BE_GREATER_THAN_ZERO hoặc INSUFFICIENT_BALANCE nếu vi phạm.',
        tags: ['domain-method', 'validation', 'wallet', 'balance'],
        complexity: 'simple',
      },
    ],
  },
  'entity/debt/DebtLoan.java': {
    summary: 'Entity JPA ánh xạ bảng debt_loans (có index idx_debt_user_active) mô tả khoản vay hoặc thẻ tín dụng: hạn mức, dư nợ gốc, lãi suất %/năm, trạng thái và thông tin ngân hàng để sinh VietQR.',
    tags: ['data-model', 'jpa-entity', 'debt', 'credit', 'index'],
    complexity: 'moderate',
    languageNotes: 'Một entity phục vụ hai mô hình nghiệp vụ (CREDIT_LINE quay vòng và TERM_LOAN trả góp); cờ disburseToWallet chỉ có ý nghĩa với TERM_LOAN.',
    classes: [
      {
        name: 'DebtLoan', lineRange: [17, 101],
        summary: 'Thực thể khoản vay gắn 1-1 với ví CREDIT: principalAmount là hạn mức (CREDIT_LINE) hoặc số tiền vay gốc (TERM_LOAN), remainingAmount là dư nợ còn phải trả, kèm bankName/bankAccount/bankAccountName để tạo mã VietQR.',
        tags: ['data-model', 'jpa-entity', 'debt', 'credit-line', 'term-loan'],
        complexity: 'moderate',
      },
    ],
    functions: [],
  },
  'entity/debt/DebtRepayment.java': {
    summary: 'Entity JPA của bảng debt_repayments ghi lại từng lần trả nợ: tiền gốc, tiền lãi, tổng đã trả cùng ảnh chụp (snapshot) walletId/walletName và phương thức thanh toán.',
    tags: ['data-model', 'jpa-entity', 'debt', 'history', 'audit-trail'],
    complexity: 'simple',
    classes: [
      {
        name: 'DebtRepayment', lineRange: [11, 56],
        summary: 'Bản ghi một lần trả nợ thuộc về một DebtLoan; lưu walletId/walletName dạng chuỗi thay vì quan hệ để giữ lịch sử kể cả khi ví bị đổi tên hoặc vô hiệu hóa.',
        tags: ['data-model', 'jpa-entity', 'debt', 'history'],
        complexity: 'simple',
      },
    ],
    functions: [],
  },
  'enums/DebtLoanStatus.java': {
    summary: 'Enum trạng thái khoản vay với ba giá trị ACTIVE, PAID và OVERDUE (OVERDUE được tính động theo dueDate và dư nợ chứ không lưu cố định).',
    tags: ['type-definition', 'enum', 'debt', 'status'],
    complexity: 'simple',
    classes: [
      {
        name: 'DebtLoanStatus', lineRange: [3, 7],
        summary: 'Định nghĩa trạng thái khoản vay: ACTIVE (còn dư nợ), PAID (đã tất toán), OVERDUE (quá hạn thanh toán).',
        tags: ['type-definition', 'enum', 'debt', 'status'],
        complexity: 'simple',
      },
    ],
    functions: [],
  },
  'enums/DebtLoanType.java': {
    summary: 'Enum phân loại khoản nợ: CREDIT_LINE (hạn mức tín dụng quay vòng như thẻ tín dụng) và TERM_LOAN (khoản vay cố định/trả góp).',
    tags: ['type-definition', 'enum', 'debt', 'credit'],
    complexity: 'simple',
    classes: [
      {
        name: 'DebtLoanType', lineRange: [3, 6],
        summary: 'Phân loại khoản nợ quyết định cách hạch toán trong DebtLoanService: CREDIT_LINE hoàn lại hạn mức khi trả gốc, TERM_LOAN thì ẩn ví khi tất toán.',
        tags: ['type-definition', 'enum', 'debt', 'credit'],
        complexity: 'simple',
      },
    ],
    functions: [],
  },
  'enums/SavingGoalStatus.java': {
    summary: 'Enum vòng đời mục tiêu tiết kiệm: IN_PROGRESS, COMPLETED (đạt mục tiêu), FULFILLED (đã dùng tiền để mua sắm) và CANCELLED.',
    tags: ['type-definition', 'enum', 'saving', 'status'],
    complexity: 'simple',
    classes: [
      {
        name: 'SavingGoalStatus', lineRange: [3, 8],
        summary: 'Bốn trạng thái của mục tiêu tiết kiệm, tách biệt COMPLETED (đủ tiền) với FULFILLED (đã chi tiêu thực tế) để tránh hiện thực hóa hai lần.',
        tags: ['type-definition', 'enum', 'saving', 'status'],
        complexity: 'simple',
      },
    ],
    functions: [],
  },
  'enums/TransactionType.java': {
    summary: 'Enum loại giao dịch dùng xuyên suốt entity, repository và service: EXPENSE (chi tiêu), INCOME (thu nhập), TRANSFER (chuyển tiền giữa các ví).',
    tags: ['type-definition', 'enum', 'transaction', 'transaction-type'],
    complexity: 'simple',
    classes: [
      {
        name: 'TransactionType', lineRange: [3, 7],
        summary: 'Ba loại giao dịch cốt lõi; TRANSFER không có danh mục và được hạch toán khác Thu/Chi trong TransactionService.',
        tags: ['type-definition', 'enum', 'transaction', 'transaction-type'],
        complexity: 'simple',
      },
    ],
    functions: [],
  },
  'enums/WalletType.java': {
    summary: 'Enum loại ví: CASH, BANK, E_WALLET, CREDIT và SAVING; được dùng để lọc ví, chặn xóa ví đang liên kết và loại ví tiết kiệm khỏi danh sách ví chi tiêu của AI.',
    tags: ['type-definition', 'enum', 'wallet', 'status'],
    complexity: 'simple',
    classes: [
      {
        name: 'WalletType', lineRange: [3, 9],
        summary: 'Năm loại ví của MoniQ; CREDIT và SAVING mang ràng buộc nghiệp vụ đặc biệt (liên kết khoản vay / mục tiêu tiết kiệm).',
        tags: ['type-definition', 'enum', 'wallet', 'status'],
        complexity: 'simple',
      },
    ],
    functions: [],
  },
  'event/createEvent/TransactionCreatedEvent.java': {
    summary: 'Sự kiện miền (Spring ApplicationEvent) mang theo Transaction vừa được tạo, được publish sau khi ghi giao dịch chi để các listener như BudgetAlertListener kiểm tra ngưỡng ngân sách.',
    tags: ['event', 'event-handler', 'transaction', 'spring-event'],
    complexity: 'simple',
    languageNotes: 'Kế thừa ApplicationEvent và dùng @Getter của Lombok; tham số khởi tạo bị đánh vần sai "sourse" nhưng vẫn là source chuẩn của ApplicationEvent.',
    classes: [
      {
        name: 'TransactionCreatedEvent', lineRange: [7, 15],
        summary: 'Lớp sự kiện bất biến (transaction là final) phát ra sau khi tạo giao dịch EXPENSE, tách logic cảnh báo ngân sách khỏi TransactionService.',
        tags: ['event', 'spring-event', 'transaction', 'decoupling'],
        complexity: 'simple',
      },
    ],
    functions: [],
  },
  'exception/ErrorCode.java': {
    summary: 'Enum tập trung toàn bộ mã lỗi nghiệp vụ của backend (code, message, HttpStatusCode) từ xác thực, ví, giao dịch, ngân sách, tiết kiệm, khoản vay đến hạn mức gọi AI; được ném qua AppException.',
    tags: ['error-handling', 'type-definition', 'enum', 'api-errors', 'validation'],
    complexity: 'moderate',
    languageNotes: 'Mỗi hằng số mang sẵn HttpStatus nên GlobalExceptionHandler chỉ cần đọc statusCode; message tiếng Việt dùng trực tiếp cho người dùng cuối.',
    classes: [
      {
        name: 'ErrorCode', lineRange: [7, 90],
        summary: 'Bảng mã lỗi duy nhất của hệ thống, nhóm theo miền: auth/user, ví, giao dịch, ngân sách, tiết kiệm (1036-1039), AI (1040-1051) và khoản vay (1042-1049).',
        tags: ['error-handling', 'enum', 'api-errors', 'http-status'],
        complexity: 'moderate',
      },
    ],
    functions: [],
  },
  'mapper/transaction/TransactionMapper.java': {
    summary: 'MapStruct mapper giữa Transaction và các DTO: khi map request → entity thì bỏ qua các quan hệ (user, ví, danh mục do service gán), khi map entity → response thì làm phẳng id/name/icon/color của ví, ví đích và danh mục.',
    tags: ['mapper', 'mapstruct', 'type-definition', 'serialization', 'transaction'],
    complexity: 'simple',
    classes: [
      {
        name: 'TransactionMapper', lineRange: [11, 31],
        summary: 'Interface @Mapper(componentModel = "spring") sinh implementation lúc build, tránh map tay trong TransactionService.',
        tags: ['mapper', 'mapstruct', 'serialization', 'transaction'],
        complexity: 'simple',
      },
    ],
    functions: [],
  },
  'mapper/wallet/WalletMapper.java': {
    summary: 'MapStruct mapper chuyển Wallet entity sang WalletResponse và phiên bản danh sách cho tầng controller.',
    tags: ['mapper', 'mapstruct', 'wallet', 'serialization'],
    complexity: 'simple',
    classes: [
      {
        name: 'WalletMapper', lineRange: [8, 14],
        summary: 'Hai method toWalletResponse và toWalletResponseList được WalletService dùng cho mọi phản hồi liên quan ví.',
        tags: ['mapper', 'mapstruct', 'wallet', 'serialization'],
        complexity: 'simple',
      },
    ],
    functions: [],
  },
  'repository/categories/CategoryRepository.java': {
    summary: 'Spring Data JPA repository cho Category, cung cấp truy vấn lấy danh mục khả dụng của người dùng (danh mục hệ thống isDefault cộng danh mục riêng, luôn lọc isActive) và các kiểm tra trùng tên/quyền sở hữu.',
    tags: ['repository', 'spring-data', 'category', 'query'],
    complexity: 'simple',
    classes: [
      {
        name: 'CategoryRepository', lineRange: [13, 32],
        summary: 'Gồm JPQL findAllAvailableCategories (isDefault = true OR user.id = :userId, có ngoặc đơn bọc điều kiện isActive) và các derived query kiểm tra tồn tại/tên cho luồng tạo và xóa danh mục.',
        tags: ['repository', 'spring-data', 'category', 'jpql'],
        complexity: 'simple',
      },
    ],
    functions: [],
  },
  'repository/debt/DebtLoanRepository.java': {
    summary: 'Spring Data JPA repository cho DebtLoan, chỉ trả các khoản vay còn isActive, kèm truy vấn có khóa bi quan để chống tranh chấp khi ghi nhận trả nợ.',
    tags: ['repository', 'spring-data', 'debt', 'locking'],
    complexity: 'simple',
    languageNotes: '@Lock(PESSIMISTIC_WRITE) trên findByIdAndUserIdForUpdate là điểm then chốt chống race condition khi hai lần trả nợ đồng thời.',
    classes: [
      {
        name: 'DebtLoanRepository', lineRange: [14, 30],
        summary: 'Các derived query lọc theo user, ví, tên và một JPQL findByIdAndUserIdForUpdate dùng khóa ghi bi quan cho recordRepayment.',
        tags: ['repository', 'spring-data', 'debt', 'pessimistic-lock'],
        complexity: 'simple',
      },
    ],
    functions: [],
  },
  'repository/debt/DebtRepaymentRepository.java': {
    summary: 'Spring Data JPA repository nhỏ cho DebtRepayment, chỉ cần truy vấn lịch sử trả nợ của một khoản vay sắp xếp theo ngày trả giảm dần.',
    tags: ['repository', 'spring-data', 'debt', 'history'],
    complexity: 'simple',
    classes: [
      {
        name: 'DebtRepaymentRepository', lineRange: [9, 12],
        summary: 'Interface JpaRepository với duy nhất derived query findByDebtLoanIdOrderByRepaymentDateDesc phục vụ màn hình chi tiết khoản vay.',
        tags: ['repository', 'spring-data', 'debt', 'history'],
        complexity: 'simple',
      },
    ],
    functions: [],
  },
  'repository/saving/SavingGoalRepository.java': {
    summary: 'Spring Data JPA repository cho SavingGoal, mọi truy vấn đều lọc isDeleted = false để loại mục tiêu đã xóa mềm và kiểm tra quyền sở hữu theo userId.',
    tags: ['repository', 'spring-data', 'saving', 'soft-delete'],
    complexity: 'simple',
    classes: [
      {
        name: 'SavingGoalRepository', lineRange: [10, 20],
        summary: 'Bốn derived query: liệt kê mục tiêu của user, tìm theo id + user (chống IDOR), kiểm tra trùng tên và kiểm tra ví đang liên kết mục tiêu.',
        tags: ['repository', 'spring-data', 'saving', 'soft-delete'],
        complexity: 'simple',
      },
    ],
    functions: [],
  },
  'repository/transaction/TransactionRepository.java': {
    summary: 'Spring Data JPA repository trung tâm của giao dịch: derived query phân trang/thùng rác/top 5 gần nhất và hai JPQL quan trọng là findDashboardTransactionsBetween (chỉ tính ví includeInTotal, ưu tiên thẻ tín dụng) và findTransactionsWithFilters (lọc đa tiêu chí).',
    tags: ['repository', 'spring-data', 'transaction', 'jpql', 'pagination'],
    complexity: 'moderate',
    languageNotes: 'Hai @Query dạng text block tuân thủ quy ước dự án: dùng dấu = đơn, bọc ngoặc điều kiện boolean và luôn loại bản ghi isDeleted.',
    classes: [
      {
        name: 'TransactionRepository', lineRange: [13, 73],
        summary: 'Cung cấp truy vấn dashboard theo khoảng ngày và truy vấn lọc theo ví, danh mục, loại, ngày, khoảng tiền, từ khóa ghi chú với Pageable cho server-side pagination.',
        tags: ['repository', 'spring-data', 'transaction', 'jpql', 'pagination'],
        complexity: 'moderate',
      },
    ],
    functions: [],
  },
  'repository/wallet/WalletRepository.java': {
    summary: 'Spring Data JPA repository cho Wallet, mọi truy vấn đều ràng buộc userId cùng isActive = true để chống đọc trộm ví của người dùng khác (IDOR).',
    tags: ['repository', 'spring-data', 'wallet', 'soft-delete'],
    complexity: 'simple',
    classes: [
      {
        name: 'WalletRepository', lineRange: [9, 19],
        summary: 'Derived query lấy ví theo user, theo loại ví, theo id + user và kiểm tra trùng tên ví — tất cả chỉ trên ví đang hoạt động.',
        tags: ['repository', 'spring-data', 'wallet', 'idor'],
        complexity: 'simple',
      },
    ],
    functions: [],
  },
  'service/ai/FinFlowAiTools.java': {
    summary: 'Bộ công cụ Spring AI function calling cho trợ lý MoniQ: cung cấp cho LLM khả năng đọc ví, tổng quan tháng, cơ cấu chi tiêu, ngân sách, mục tiêu tiết kiệm, khoản vay, so sánh tháng trước, tra cứu RAG trên Qdrant và tạo bản nháp giao dịch chờ người dùng xác nhận.',
    tags: ['service', 'ai', 'tool-calling', 'rag', 'finance'],
    complexity: 'complex',
    languageNotes: 'Mỗi method @Tool nhận ToolContext để lấy userId và ghi TransactionDraftDto vào AtomicReference "draftHolder"; toàn bộ dữ liệu trả về là chuỗi đã định dạng tiếng Việt thay vì JSON để LLM đọc trực tiếp.',
    classes: [
      {
        name: 'FinFlowAiTools', lineRange: [39, 517],
        summary: 'Component stateless với 7 repository và VectorStore; 10 method @Tool chia thành nhóm đọc dữ liệu tài chính, tra cứu tri thức và soạn bản nháp giao dịch (không bao giờ ghi DB).',
        tags: ['service', 'ai', 'tool-calling', 'spring-ai', 'finance'],
        complexity: 'complex',
      },
    ],
    functions: [
      { name: 'getUserWalletsAndBalance', lineRange: [67, 90], summary: 'Liệt kê từng ví kèm loại, số dư và đánh dấu ví có tính vào tổng hay không, sau đó cộng ra tổng tài sản khả dụng cho LLM.', tags: ['ai-tool', 'wallet', 'read-only', 'reporting'], complexity: 'simple' },
      { name: 'getMonthlyFinancialSummary', lineRange: [92, 119], summary: 'Tổng hợp thu nhập, chi tiêu, dòng tiền ròng và số lượng giao dịch của một tháng/năm từ các ví được tính vào tổng.', tags: ['ai-tool', 'analytics', 'monthly-summary'], complexity: 'moderate' },
      { name: 'getCategoryExpenseBreakdown', lineRange: [121, 160], summary: 'Nhóm chi tiêu theo tên danh mục trong tháng, tính phần trăm trên tổng chi và sắp xếp giảm dần để tư vấn khoản tốn kém nhất.', tags: ['ai-tool', 'analytics', 'category', 'expense'], complexity: 'moderate' },
      { name: 'getBudgetStatus', lineRange: [162, 199], summary: 'Đối chiếu số tiền đã chi theo danh mục với hạn mức ngân sách của tháng và gắn nhãn an toàn / cảnh báo sắp đầy / đã vượt ngân sách.', tags: ['ai-tool', 'budget', 'alerting'], complexity: 'moderate' },
      { name: 'getSavingGoalsProgress', lineRange: [201, 226], summary: 'Liệt kê mục tiêu tiết kiệm với số tiền tích lũy (số dư ví SAVING), mục tiêu, phần trăm hoàn thành và hạn chót.', tags: ['ai-tool', 'saving', 'progress'], complexity: 'moderate' },
      { name: 'getAvailableCategoriesAndWallets', lineRange: [228, 249], summary: 'Trả danh sách tên ví chi tiêu (loại trừ ví SAVING) và danh mục THU/CHI để LLM đối chiếu trước khi soạn bản nháp giao dịch.', tags: ['ai-tool', 'wallet', 'category', 'context-provider'], complexity: 'moderate' },
      { name: 'prepareTransactionDraft', lineRange: [251, 331], summary: 'Kiểm tra số tiền/loại giao dịch, khớp ví và danh mục gần đúng (fallback phần tử đầu), cảnh báo thiếu số dư rồi ghi TransactionDraftDto vào draftHolder trong ToolContext mà không ghi database.', tags: ['ai-tool', 'draft', 'validation', 'human-in-the-loop'], complexity: 'complex' },
      { name: 'searchFinancialKnowledge', lineRange: [333, 359], summary: 'Truy vấn Qdrant với topK=3, similarityThreshold 0.5 và filter scope == FINFLOW_KB, trả tài liệu tham khảo hoặc thông báo kho tri thức tạm không khả dụng khi lỗi.', tags: ['ai-tool', 'rag', 'vector-store', 'resilience'], complexity: 'moderate' },
      { name: 'getDebtLoansOverview', lineRange: [360, 419], summary: 'Tổng hợp dư nợ, gốc/hạn mức, hạn mức khả dụng trên ví, lãi ước tính mỗi tháng và trạng thái quá hạn của toàn bộ khoản vay để tư vấn trả nợ.', tags: ['ai-tool', 'debt', 'analysis'], complexity: 'complex' },
      { name: 'getMonthOverMonthComparison', lineRange: [420, 481], summary: 'So sánh thu nhập và chi tiêu tháng hiện tại với tháng liền trước (kèm % tăng/giảm) và liệt kê Top 3 khoản chi lớn nhất trong tháng.', tags: ['ai-tool', 'analytics', 'comparison', 'trend'], complexity: 'complex' },
    ],
  },
  'service/analytics/AnalyticsService.java': {
    summary: 'Tầng nghiệp vụ cho dashboard và báo cáo: tính tổng thu/chi/tiết kiệm kèm tốc độ tăng trưởng so với tháng trước, dựng chuỗi dòng tiền 12 tháng và cơ cấu chi tiêu theo danh mục.',
    tags: ['service', 'analytics', 'reporting', 'dashboard'],
    complexity: 'moderate',
    classes: [
      {
        name: 'AnalyticsService', lineRange: [29, 197],
        summary: 'Service chỉ đọc dữ liệu qua TransactionRepository và WalletRepository, xác thực người dùng bằng AuthenticationService rồi trả các DTO DashboardSummaryResponse, CashFlowResponse, CategoryExpenseResponse.',
        tags: ['service', 'analytics', 'dashboard', 'read-only'],
        complexity: 'moderate',
      },
    ],
    functions: [
      { name: 'getDashboardSummary', lineRange: [38, 83], summary: 'Tính tổng thu, tổng chi, tiết kiệm ròng của tháng hiện tại cùng tốc độ tăng trưởng so với tháng trước và tăng trưởng tài sản ròng (suy ra từ tổng số dư ví includeInTotal).', tags: ['analytics', 'dashboard', 'growth-rate'], complexity: 'complex' },
      { name: 'getCashFlow', lineRange: [85, 113], summary: 'Lấy toàn bộ giao dịch trong năm rồi nhóm theo tháng để dựng 12 điểm dữ liệu thu/chi cho biểu đồ dòng tiền.', tags: ['analytics', 'cash-flow', 'chart'], complexity: 'moderate' },
      { name: 'getCategoryExpenses', lineRange: [115, 177], summary: 'Tùy chọn phạm vi ngày/tháng/năm để tổng hợp chi tiêu theo danh mục, tính phần trăm và trả kèm màu/icon, sắp xếp giảm dần theo số tiền.', tags: ['analytics', 'category', 'expense', 'aggregation'], complexity: 'complex' },
    ],
  },
  'service/debt/DebtLoanService.java': {
    summary: 'Tầng nghiệp vụ quản lý khoản vay và thẻ tín dụng: tạo khoản vay kèm ví CREDIT, cập nhật hạn mức, ghi nhận trả nợ có hạch toán gốc thành TRANSFER và lãi thành EXPENSE, tính lãi ước tính và sinh URL VietQR.',
    tags: ['service', 'debt', 'credit', 'transaction', 'business-logic'],
    complexity: 'complex',
    languageNotes: 'recordRepayment dựa vào khóa bi quan findByIdAndUserIdForUpdate; trả gốc dùng TRANSFER để không thổi phồng chi tiêu tháng, còn trả lãi dùng EXPENSE với danh mục hệ thống "Trả lãi vay".',
    classes: [
      {
        name: 'DebtLoanService', lineRange: [43, 460],
        summary: 'Phối hợp DebtLoanRepository, DebtRepaymentRepository, WalletRepository, TransactionRepository và CategoryRepository; giữ tính nhất quán giữa dư nợ khoản vay và số dư ví CREDIT liên kết trong mọi thao tác.',
        tags: ['service', 'debt', 'business-logic', 'consistency'],
        complexity: 'complex',
      },
    ],
    functions: [
      { name: 'createDebtLoan', lineRange: [56, 129], summary: 'Tạo khoản vay và ví CREDIT tương ứng: CREDIT_LINE đặt số dư ví bằng hạn mức trừ dư nợ ban đầu, TERM_LOAN phụ thuộc cờ disburseToWallet; chặn trùng tên với khoản vay hoặc ví đang hoạt động.', tags: ['debt', 'creation', 'wallet-sync', 'validation'], complexity: 'complex' },
      { name: 'getSummary', lineRange: [130, 165], summary: 'Cộng dồn dư nợ, gốc/hạn mức, hạn mức khả dụng trên ví đang hoạt động và lãi ước tính mỗi tháng, đồng thời đếm số khoản đang hoạt động và quá hạn.', tags: ['debt', 'aggregation', 'summary'], complexity: 'moderate' },
      { name: 'getMyDebtLoans', lineRange: [166, 180], summary: 'Lọc danh sách khoản vay theo loại, trạng thái thực tế (PAID/OVERDUE/ACTIVE) và từ khóa trên tên khoản vay hoặc tên bên cho vay.', tags: ['debt', 'filtering', 'search'], complexity: 'simple' },
      { name: 'getDebtLoanDetail', lineRange: [182, 209], summary: 'Trả chi tiết khoản vay kèm toàn bộ lịch sử trả nợ và URL VietQR để người dùng quét thanh toán.', tags: ['debt', 'detail', 'vietqr'], complexity: 'moderate' },
      { name: 'updateDebtLoan', lineRange: [210, 258], summary: 'Cập nhật từng trường của khoản vay; đổi tên thì đồng bộ sang ví, chỉnh hạn mức CREDIT_LINE không được thấp hơn dư nợ và tính lại số dư ví khả dụng.', tags: ['debt', 'update', 'wallet-sync', 'validation'], complexity: 'complex' },
      { name: 'recordRepayment', lineRange: [259, 367], summary: 'Ghi nhận một lần trả nợ: trừ ví thanh toán, hoàn hạn mức cho CREDIT_LINE, ẩn ví khi TERM_LOAN tất toán, tạo giao dịch TRANSFER cho gốc và EXPENSE cho lãi, rồi lưu DebtRepayment.', tags: ['debt', 'repayment', 'accounting', 'pessimistic-lock'], complexity: 'complex' },
      { name: 'deleteDebtLoan', lineRange: [368, 382], summary: 'Xóa mềm khoản vay và vô hiệu hóa ví CREDIT liên kết để ví không còn xuất hiện trong danh sách.', tags: ['debt', 'soft-delete', 'crud'], complexity: 'simple' },
      { name: 'buildVietQrUrl', lineRange: [384, 402], summary: 'Sinh URL ảnh VietQR Napas (img.vietqr.io) với số tiền còn nợ và nội dung chuyển khoản "<tên> tra no <khoản vay>" đã URL-encode; trả null nếu thiếu thông tin ngân hàng hoặc đã hết nợ.', tags: ['vietqr', 'payment', 'url-builder'], complexity: 'moderate' },
      { name: 'calculateMonthlyInterest', lineRange: [418, 427], summary: 'Ước tính lãi phải trả mỗi tháng bằng dư nợ nhân lãi suất năm chia 1200, trả 0 khi dư nợ hoặc lãi suất không dương.', tags: ['debt', 'interest', 'calculation'], complexity: 'simple' },
      { name: 'toResponse', lineRange: [429, 455], summary: 'Chuyển DebtLoan sang DTO, bổ sung trạng thái thực tế theo ngày, hạn mức khả dụng trên ví và cờ quá hạn.', tags: ['debt', 'mapping', 'dto'], complexity: 'moderate' },
    ],
  },
  'service/report/ExcelExportService.java': {
    summary: 'Sinh file Excel sao kê giao dịch bằng Apache POI (XSSF): tiêu đề, thông tin tài khoản, dòng tổng thu/chi/chênh lệch, header 8 cột và từng dòng giao dịch với số tiền tô màu theo loại.',
    tags: ['service', 'report', 'excel', 'export', 'apache-poi'],
    complexity: 'moderate',
    languageNotes: 'Workbook và ByteArrayOutputStream đặt trong try-with-resources; mọi style được tạo một lần rồi tái sử dụng cho các ô để giảm bộ nhớ.',
    classes: [
      {
        name: 'ExcelExportService', lineRange: [16, 178],
        summary: 'Service không trạng thái, chỉ nhận danh sách Transaction cùng username và trả mảng byte của workbook; lỗi IO được bọc thành RuntimeException tiếng Việt.',
        tags: ['service', 'report', 'excel', 'export'],
        complexity: 'moderate',
      },
    ],
    functions: [
      { name: 'exportTransactions', lineRange: [21, 124], summary: 'Dựng sheet "Sao kê giao dịch": gộp ô tiêu đề, dòng tài khoản và tổng thu/chi, header 8 cột, sau đó ghi từng giao dịch với số tiền xanh cho thu và đỏ cho chi, cuối cùng auto-size cột.', tags: ['export', 'excel', 'report', 'formatting'], complexity: 'complex' },
    ],
  },
  'service/saving/SavingGoalService.java': {
    summary: 'Tầng nghiệp vụ mục tiêu tiết kiệm: mỗi mục tiêu gắn một ví SAVING, hỗ trợ tạo kèm nạp tiền khởi điểm, nạp/rút tiền qua giao dịch TRANSFER, hiện thực hóa mục tiêu thành giao dịch EXPENSE và đóng mục tiêu hoàn tiền.',
    tags: ['service', 'saving', 'goal', 'transaction', 'business-logic'],
    complexity: 'complex',
    languageNotes: 'Số tiền tích lũy được suy ra trực tiếp từ số dư ví SAVING thay vì lưu trường riêng, nhờ đó trạng thái COMPLETED/IN_PROGRESS luôn khớp với số dư.',
    classes: [
      {
        name: 'SavingGoalService', lineRange: [34, 322],
        summary: 'Điều phối SavingGoalRepository, WalletRepository, TransactionRepository, CategoryRepository và AuthenticationService; mọi thao tác tiền tệ đều đi qua executeTransfer để ghi kèm giao dịch TRANSFER.',
        tags: ['service', 'saving', 'wallet-sync', 'business-logic'],
        complexity: 'complex',
      },
    ],
    functions: [
      { name: 'createGoal', lineRange: [46, 88], summary: 'Tạo mục tiêu và ví SAVING cùng tên với màu/icon mặc định; nếu có ví nguồn và tiền khởi điểm thì chuyển ngay vào ví tiết kiệm và tự chuyển COMPLETED khi đã đủ mục tiêu.', tags: ['saving', 'creation', 'wallet-sync'], complexity: 'complex' },
      { name: 'getMyGoals', lineRange: [89, 95], summary: 'Trả toàn bộ mục tiêu tiết kiệm chưa xóa mềm của người dùng hiện tại, sắp xếp theo thời điểm tạo giảm dần.', tags: ['saving', 'read-only', 'list'], complexity: 'simple' },
      { name: 'getGoalById', lineRange: [96, 102], summary: 'Lấy một mục tiêu theo id kèm ràng buộc userId để chống truy cập trái phép (IDOR).', tags: ['saving', 'read-only', 'idor'], complexity: 'simple' },
      { name: 'updateGoal', lineRange: [104, 132], summary: 'Cập nhật tên, số tiền mục tiêu, màu và icon; đồng bộ tên sang ví SAVING và tự điều chỉnh trạng thái COMPLETED/IN_PROGRESS theo số dư hiện tại.', tags: ['saving', 'update', 'state-sync'], complexity: 'moderate' },
      { name: 'depositMoney', lineRange: [134, 151], summary: 'Nạp tiền vào mục tiêu bằng giao dịch TRANSFER từ ví nguồn sang ví tiết kiệm, đặt lại trạng thái COMPLETED nếu đã đạt mục tiêu.', tags: ['saving', 'deposit', 'transfer'], complexity: 'moderate' },
      { name: 'withdrawMoney', lineRange: [152, 176], summary: 'Rút tiền từ ví tiết kiệm về ví đích đang hoạt động; chặn khi số dư nhỏ hơn mục tiêu và hạ trạng thái COMPLETED về IN_PROGRESS.', tags: ['saving', 'withdraw', 'validation'], complexity: 'moderate' },
      { name: 'fulfillGoal', lineRange: [177, 222], summary: 'Hiện thực hóa mục tiêu: chặn nếu đã FULFILLED, đưa số dư ví tiết kiệm về 0, tạo giao dịch EXPENSE theo danh mục người dùng chọn và đánh dấu FULFILLED.', tags: ['saving', 'fulfill', 'expense', 'state-machine'], complexity: 'complex' },
      { name: 'deleteGoal', lineRange: [223, 248], summary: 'Đóng mục tiêu: bắt buộc có ví đích để hoàn phần tiền còn lại, vô hiệu hóa ví SAVING và xóa mềm mục tiêu với trạng thái CANCELLED.', tags: ['saving', 'soft-delete', 'refund'], complexity: 'moderate' },
      { name: 'executeTransfer', lineRange: [254, 281], summary: 'Chuyển tiền nội bộ giữa hai ví: kiểm tra khác ví, đủ số dư, cập nhật số dư hai ví và ghi một giao dịch TRANSFER với ghi chú tương ứng.', tags: ['wallet', 'transfer', 'accounting'], complexity: 'moderate' },
      { name: 'toResponse', lineRange: [282, 321], summary: 'Tính phần trăm hoàn thành (giới hạn 100%), số tiền còn thiếu, số ngày còn lại tới hạn và cờ isCompleted để trả DTO mục tiêu tiết kiệm.', tags: ['saving', 'mapping', 'progress'], complexity: 'complex' },
    ],
  },
  'service/transaction/TransactionService.java': {
    summary: 'Tầng nghiệp vụ trung tâm của giao dịch: tạo Thu/Chi, chuyển khoản giữa ví, sửa/xóa mềm/khôi phục/xóa vĩnh viễn, lọc phân trang đa tiêu chí, xuất Excel và đồng bộ dư nợ thẻ tín dụng liên kết.',
    tags: ['service', 'transaction', 'business-logic', 'wallet', 'export'],
    complexity: 'complex',
    languageNotes: 'Mọi thao tác tiền tệ dùng Wallet.debit/credit để tái sử dụng kiểm tra số dư; giao dịch chi phát TransactionCreatedEvent để BudgetAlertListener xử lý bất đồng bộ.',
    classes: [
      {
        name: 'TransactionService', lineRange: [38, 412],
        summary: 'Điều phối 4 repository, TransactionMapper, ApplicationEventPublisher và ExcelExportService; đảm bảo hoàn tác số dư chính xác khi xóa/sửa và bỏ qua ví đích của khoản vay kỳ hạn.',
        tags: ['service', 'transaction', 'event-publishing', 'business-logic'],
        complexity: 'complex',
      },
    ],
    functions: [
      { name: 'createTransaction', lineRange: [52, 91], summary: 'Tạo giao dịch Thu/Chi: chặn TRANSFER, trừ hoặc cộng số dư ví, đồng bộ dư nợ nếu ví là thẻ tín dụng, gán balanceAfter và phát TransactionCreatedEvent cho giao dịch chi.', tags: ['transaction', 'creation', 'event-publishing', 'wallet-sync'], complexity: 'complex' },
      { name: 'transferMoney', lineRange: [93, 128], summary: 'Chuyển tiền giữa hai ví đang hoạt động của cùng user: chặn trùng ví, trừ ví nguồn, cộng ví đích và ghi giao dịch TRANSFER kèm số dư sau.', tags: ['transaction', 'transfer', 'wallet'], complexity: 'moderate' },
      { name: 'deleteTransaction', lineRange: [130, 156], summary: 'Xóa mềm giao dịch và hoàn tác biến động số dư tương ứng (hoàn tiền chi, thu hồi tiền thu, đảo hai chiều khi chuyển khoản), bỏ qua ví đích của khoản vay kỳ hạn.', tags: ['transaction', 'soft-delete', 'rollback'], complexity: 'moderate' },
      { name: 'restoreTransaction', lineRange: [158, 188], summary: 'Khôi phục giao dịch từ thùng rác sau khi kiểm tra chủ sở hữu và áp dụng lại đúng biến động số dư theo loại giao dịch.', tags: ['transaction', 'restore', 'rollback'], complexity: 'moderate' },
      { name: 'permanentDeleteTransaction', lineRange: [191, 198], summary: 'Xóa vĩnh viễn giao dịch khỏi database sau khi xác thực giao dịch thuộc user hiện tại.', tags: ['transaction', 'hard-delete', 'destructive'], complexity: 'simple' },
      { name: 'getTrashTransactions', lineRange: [201, 205], summary: 'Liệt kê giao dịch đã xóa mềm của user, sắp xếp theo thời điểm xóa giảm dần cho màn hình thùng rác.', tags: ['transaction', 'trash', 'read-only'], complexity: 'simple' },
      { name: 'updateTransaction', lineRange: [207, 268], summary: 'Sửa giao dịch Thu/Chi: hoàn tác số dư ví cũ, áp dụng số tiền/ví/danh mục mới, kiểm tra đủ số dư và cập nhật balanceAfter, ngày, ghi chú, ảnh hóa đơn.', tags: ['transaction', 'update', 'wallet-sync'], complexity: 'complex' },
      { name: 'updateTransfer', lineRange: [270, 332], summary: 'Sửa giao dịch chuyển khoản: đảo số dư của ví nguồn/đích cũ rồi áp dụng ví và số tiền mới, chặn trường hợp nguồn trùng đích.', tags: ['transaction', 'transfer', 'update'], complexity: 'complex' },
      { name: 'getRecentTransaction', lineRange: [334, 340], summary: 'Trả 5 giao dịch mới nhất của user phục vụ widget Recent Transactions trên Dashboard.', tags: ['transaction', 'read-only', 'dashboard'], complexity: 'simple' },
      { name: 'getTransactionsWithFilter', lineRange: [343, 364], summary: 'Chuẩn hóa bộ lọc (ngày đầu/cuối ngày, keyword, ví, danh mục) rồi gọi truy vấn phân trang findTransactionsWithFilters và map sang DTO.', tags: ['transaction', 'filtering', 'pagination'], complexity: 'moderate' },
      { name: 'exportTransactionsToExcel', lineRange: [366, 380], summary: 'Lấy tối đa 10.000 giao dịch thỏa bộ lọc (sắp xếp theo ngày giảm dần) và ủy quyền tạo file Excel cho ExcelExportService.', tags: ['transaction', 'export', 'excel'], complexity: 'moderate' },
      { name: 'syncCreditLoanDebtDelta', lineRange: [381, 400], summary: 'Khi số dư ví CREDIT thay đổi, cộng/trừ delta vào dư nợ khoản vay CREDIT_LINE liên kết và tự đánh dấu PAID hoặc ACTIVE theo dư nợ mới.', tags: ['debt', 'wallet-sync', 'consistency'], complexity: 'moderate' },
    ],
  },
  'service/wallet/WalletService.java': {
    summary: 'Tầng nghiệp vụ quản lý ví: tạo, đọc theo loại, cập nhật, bật/tắt tính vào tổng tài sản, xóa mềm có kiểm tra ràng buộc với khoản vay và mục tiêu tiết kiệm, khôi phục và xóa vĩnh viễn.',
    tags: ['service', 'wallet', 'crud', 'business-logic'],
    complexity: 'moderate',
    classes: [
      {
        name: 'WalletService', lineRange: [28, 157],
        summary: 'Phối hợp WalletRepository, WalletMapper, AuthenticationService cùng DebtLoanRepository/SavingGoalRepository để chặn xóa ví đang được tham chiếu.',
        tags: ['service', 'wallet', 'crud', 'referential-integrity'],
        complexity: 'moderate',
      },
    ],
    functions: [
      { name: 'createWallet', lineRange: [40, 61], summary: 'Tạo ví mới với số dư ban đầu, tiền tệ VND, cờ includeInTotal mặc định true và chặn trùng tên với ví đang hoạt động của user.', tags: ['wallet', 'creation', 'validation'], complexity: 'moderate' },
      { name: 'getMyWallets', lineRange: [62, 66], summary: 'Trả danh sách ví đang hoạt động của người dùng hiện tại dưới dạng WalletResponse.', tags: ['wallet', 'read-only', 'list'], complexity: 'simple' },
      { name: 'getMyWalletsOfType', lineRange: [67, 71], summary: 'Lọc ví đang hoạt động theo WalletType (ví dụ chỉ lấy ví ngân hàng hoặc ví tiết kiệm).', tags: ['wallet', 'filtering', 'read-only'], complexity: 'simple' },
      { name: 'getWalletById', lineRange: [73, 78], summary: 'Lấy ví theo id nhưng chỉ trả về khi ví thuộc user đang đăng nhập, nếu không ném WALLET_NOT_FOUND.', tags: ['wallet', 'read-only', 'idor'], complexity: 'simple' },
      { name: 'updateWallet', lineRange: [79, 97], summary: 'Cập nhật tên, loại và cờ includeInTotal của ví; chỉ kiểm tra trùng tên khi tên thực sự thay đổi.', tags: ['wallet', 'update', 'validation'], complexity: 'moderate' },
      { name: 'transferState', lineRange: [98, 110], summary: 'Đảo cờ includeInTotal để bật/tắt việc tính ví vào tổng tài sản (ví dụ thẻ tín dụng mặc định không tính).', tags: ['wallet', 'toggle', 'net-worth'], complexity: 'simple' },
      { name: 'deleteWallet', lineRange: [112, 125], summary: 'Xóa mềm ví nhưng chặn khi ví CREDIT còn khoản vay hoặc ví SAVING còn mục tiêu tiết kiệm, hướng người dùng xóa từ module tương ứng.', tags: ['wallet', 'soft-delete', 'referential-integrity'], complexity: 'moderate' },
      { name: 'getTotalBalance', lineRange: [127, 137], summary: 'Cộng số dư các ví có includeInTotal = true và trả kèm tổng số ví cho widget tổng tài sản.', tags: ['wallet', 'aggregation', 'net-worth'], complexity: 'simple' },
      { name: 'restoreWallet', lineRange: [138, 147], summary: 'Kích hoạt lại ví đã xóa mềm sau khi xác thực ví thuộc user hiện tại.', tags: ['wallet', 'restore', 'recovery'], complexity: 'simple' },
      { name: 'permanentDeleteWallet', lineRange: [148, 155], summary: 'Xóa vĩnh viễn ví khỏi database kèm kiểm tra chủ sở hữu.', tags: ['wallet', 'hard-delete', 'destructive'], complexity: 'simple' },
    ],
  },
};

const batchFiles = INPUT.batchFiles.map((f) => f.path);
const missing = batchFiles.filter((p) => !FILES[p.replace(BASE, '')]);
if (missing.length) throw new Error('Missing semantic data for: ' + missing.join(', '));

const nodes = [];
const edges = [];

for (const path of batchFiles) {
  const rel = path.replace(BASE, '');
  const data = FILES[rel];
  const baseName = path.split('/').pop();
  nodes.push({
    id: `file:${path}`,
    type: 'file',
    name: baseName,
    filePath: path,
    summary: data.summary,
    tags: data.tags,
    complexity: data.complexity,
    ...(data.languageNotes ? { languageNotes: data.languageNotes } : {}),
  });

  for (const c of data.classes) {
    const cid = `class:${path}:${c.name}`;
    nodes.push({
      id: cid,
      type: 'class',
      name: c.name,
      filePath: path,
      lineRange: c.lineRange,
      summary: c.summary,
      tags: c.tags,
      complexity: c.complexity,
    });
    edges.push({ source: `file:${path}`, target: cid, type: 'contains', direction: 'forward', weight: 1.0 });
    edges.push({ source: `file:${path}`, target: cid, type: 'exports', direction: 'forward', weight: 0.8 });
  }

  for (const fn of data.functions) {
    const fid = `function:${path}:${fn.name}`;
    nodes.push({
      id: fid,
      type: 'function',
      name: fn.name,
      filePath: path,
      lineRange: fn.lineRange,
      summary: fn.summary,
      tags: fn.tags,
      complexity: fn.complexity,
    });
    edges.push({ source: `file:${path}`, target: fid, type: 'contains', direction: 'forward', weight: 1.0 });
  }

  for (const target of importData[path] || []) {
    edges.push({ source: `file:${path}`, target: `file:${target}`, type: 'imports', direction: 'forward', weight: 0.7 });
  }
}

// calls edges (cross-file, verified against source + neighborMap symbols)
const CALLS = [
  ['service/transaction/TransactionService.java', 'function:' + BASE + 'entity/Wallet.java:debit'],
  ['service/debt/DebtLoanService.java', 'function:' + BASE + 'entity/Wallet.java:debit'],
  ['service/transaction/TransactionService.java', 'function:' + BASE + 'service/report/ExcelExportService.java:exportTransactions'],
  ['service/analytics/AnalyticsService.java', 'function:' + BASE + 'service/auth/AuthenticationService.java:getUserByContext'],
  ['service/debt/DebtLoanService.java', 'function:' + BASE + 'service/auth/AuthenticationService.java:getUserByContext'],
  ['service/saving/SavingGoalService.java', 'function:' + BASE + 'service/auth/AuthenticationService.java:getUserByContext'],
  ['service/transaction/TransactionService.java', 'function:' + BASE + 'service/auth/AuthenticationService.java:getUserByContext'],
  ['service/wallet/WalletService.java', 'function:' + BASE + 'service/auth/AuthenticationService.java:getUserByContext'],
];
for (const [src, target] of CALLS) {
  edges.push({ source: `file:${BASE}${src}`, target, type: 'calls', direction: 'forward', weight: 0.8 });
}

// ---- split into parts ----
const nodeCount = nodes.length;
const edgeCount = edges.length;
let parts = Math.max(1, Math.ceil(Math.max(nodeCount / 60, edgeCount / 120)));
parts = Math.max(parts, 5); // keep each part comfortably inside node/edge limits
const per = Math.ceil(batchFiles.length / parts);
const sorted = [...batchFiles].sort((a, b) => a.localeCompare(b));

const outDir = `${PROJECT_ROOT}/.ua/intermediate`;
const written = [];
for (let k = 1; k <= parts; k++) {
  const chunk = new Set(sorted.slice((k - 1) * per, k * per));
  if (chunk.size === 0) continue;
  const pNodes = nodes.filter((n) => chunk.has(n.filePath));
  const pIds = new Set(pNodes.map((n) => n.id));
  const pEdges = edges.filter((e) => pIds.has(e.source));
  const file = `${outDir}/batch-5-part-${k}.json`;
  fs.writeFileSync(file, JSON.stringify({ nodes: pNodes, edges: pEdges }, null, 2), 'utf8');
  written.push({ file, nodes: pNodes.length, edges: pEdges.length, files: [...chunk] });
}

console.log('total nodes', nodeCount, 'total edges', edgeCount);
for (const w of written) console.log(w.file, 'nodes', w.nodes, 'edges', w.edges, 'files', w.files.length);
