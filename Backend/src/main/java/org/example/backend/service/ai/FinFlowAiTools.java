package org.example.backend.service.ai;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.dto.request.analytics.ForecastRequest;
import org.example.backend.dto.response.ai.TransactionDraftDto;
import org.example.backend.dto.response.analytics.ForecastResponse;
import org.example.backend.dto.response.analytics.HealthResponse;
import org.example.backend.entity.*;
import org.example.backend.entity.debt.DebtLoan;
import org.example.backend.enums.CategoryType;
import org.example.backend.enums.DebtLoanType;
import org.example.backend.enums.TransactionType;
import org.example.backend.enums.WalletType;
import org.example.backend.repository.budget.BudgetRepository;
import org.example.backend.repository.categories.CategoryRepository;
import org.example.backend.repository.debt.DebtLoanRepository;
import org.example.backend.repository.saving.SavingGoalRepository;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.analytics.ForecastService;
import org.example.backend.service.analytics.HealthService;
import org.example.backend.service.analytics.SpendingAnomalyService;
import org.example.backend.service.analytics.MonthlyReportService;
import org.springframework.ai.chat.model.ToolContext;
import org.springframework.ai.document.Document;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.concurrent.atomic.AtomicReference;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class FinFlowAiTools {

    WalletRepository walletRepository;
    TransactionRepository transactionRepository;
    CategoryRepository categoryRepository;
    BudgetRepository budgetRepository;
    SavingGoalRepository savingGoalRepository;
    DebtLoanRepository debtLoanRepository;
    VectorStore vectorStore;
    HealthService healthService;
    ForecastService forecastService;
    SpendingAnomalyService spendingAnomalyService;
    MonthlyReportService monthlyReportService;

    private String getUserId(ToolContext toolContext) {
        Object userId = toolContext.getContext().get("userId");
        if (userId == null) {
            throw new IllegalStateException("Không xác định được người dùng hiện tại");
        }
        return userId.toString();
    }

    private String formatVnd(BigDecimal amount) {
        if (amount == null) return "0 đ";
        NumberFormat nf = NumberFormat.getInstance(Locale.of("vi", "VN"));
        return nf.format(amount) + " đ";
    }

    @Tool(description = "Lấy danh sách tên các ví, số dư từng ví và tổng tài sản khả dụng của người dùng")
    public String getUserWalletsAndBalance(ToolContext toolContext) {
        String userId = getUserId(toolContext);
        List<Wallet> wallets = walletRepository.findByUserIdAndIsActiveTrue(userId);
        if (wallets.isEmpty()) {
            return "Người dùng hiện chưa có ví nào trên hệ thống.";
        }

        BigDecimal totalIncluded = BigDecimal.ZERO;
        StringBuilder sb = new StringBuilder("Danh sách ví hiện có:\n");
        for (Wallet w : wallets) {
            boolean included = Boolean.TRUE.equals(w.getIncludeInTotal());
            if (included) {
                totalIncluded = totalIncluded.add(w.getBalance());
            }
            sb.append(String.format("- %s (Loại: %s): %s [%s]\n",
                    w.getName(),
                    w.getType().name(),
                    formatVnd(w.getBalance()),
                    included ? "Tính vào tổng" : "Không tính vào tổng"));
        }
        sb.append("=> Tổng tài sản khả dụng: ").append(formatVnd(totalIncluded));
        return sb.toString();
    }

    @Tool(description = "Xem tổng thu nhập, tổng chi tiêu và dòng tiền tiết kiệm ròng trong một tháng và năm cụ thể")
    public String getMonthlyFinancialSummary(
            @ToolParam(description = "Tháng cần xem (từ 1 đến 12)") int month,
            @ToolParam(description = "Năm cần xem (ví dụ: 2026)") int year,
            ToolContext toolContext
    ) {
        String userId = getUserId(toolContext);
        YearMonth ym = YearMonth.of(year, month);
        LocalDateTime start = ym.atDay(1).atStartOfDay();
        LocalDateTime end = ym.atEndOfMonth().atTime(23, 59, 59, 999999999);

        List<Transaction> txs = transactionRepository.findDashboardTransactionsBetween(userId, start, end);
        BigDecimal income = BigDecimal.ZERO;
        BigDecimal expense = BigDecimal.ZERO;

        for (Transaction tx : txs) {
            if (tx.getType() == TransactionType.INCOME) {
                income = income.add(tx.getAmount());
            } else if (tx.getType() == TransactionType.EXPENSE) {
                expense = expense.add(tx.getAmount());
            }
        }
        BigDecimal net = income.subtract(expense);
        return String.format(
                "Tổng quan tháng %d/%d (từ các ví tính vào tổng):\n- Tổng thu nhập: %s\n- Tổng chi tiêu: %s\n- Dòng tiền ròng: %s\n- Số lượng giao dịch: %d",
                month, year, formatVnd(income), formatVnd(expense), formatVnd(net), txs.size()
        );
    }

    @Transactional(readOnly = true)
    @Tool(description = "Phân tích chi tiêu theo từng danh mục trong một tháng và năm cụ thể để biết mục nào tốn tiền nhất")
    public String getCategoryExpenseBreakdown(
            @ToolParam(description = "Tháng cần phân tích (1-12)") int month,
            @ToolParam(description = "Năm cần phân tích") int year,
            ToolContext toolContext
    ) {
        String userId = getUserId(toolContext);
        YearMonth ym = YearMonth.of(year, month);
        LocalDateTime start = ym.atDay(1).atStartOfDay();
        LocalDateTime end = ym.atEndOfMonth().atTime(23, 59, 59, 999999999);

        List<Transaction> txs = transactionRepository.findDashboardTransactionsBetween(userId, start, end);
        Map<String, BigDecimal> map = new HashMap<>();
        BigDecimal totalExpense = BigDecimal.ZERO;

        for (Transaction tx : txs) {
            if (tx.getType() == TransactionType.EXPENSE && tx.getCategory() != null) {
                map.merge(tx.getCategory().getName(), tx.getAmount(), BigDecimal::add);
                totalExpense = totalExpense.add(tx.getAmount());
            }
        }

        if (totalExpense.compareTo(BigDecimal.ZERO) == 0) {
            return String.format("Tháng %d/%d chưa có khoản chi tiêu nào.", month, year);
        }

        List<Map.Entry<String, BigDecimal>> sorted = new ArrayList<>(map.entrySet());
        sorted.sort((a, b) -> b.getValue().compareTo(a.getValue()));

        StringBuilder sb = new StringBuilder(String.format("Cơ cấu chi tiêu tháng %d/%d (Tổng: %s):\n", month, year, formatVnd(totalExpense)));
        for (var entry : sorted) {
            BigDecimal pct = entry.getValue()
                    .divide(totalExpense, 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100))
                    .setScale(1, RoundingMode.HALF_UP);
            sb.append(String.format("- %s: %s (%.1f%%)\n", entry.getKey(), formatVnd(entry.getValue()), pct.doubleValue()));
        }
        return sb.toString();
    }

    @Transactional(readOnly = true)
    @Tool(description = "Kiểm tra tình hình các ngân sách chi tiêu (Budget) trong tháng/năm xem mục nào còn dư hay sắp/đã vượt hạn mức")
    public String getBudgetStatus(
            @ToolParam(description = "Tháng cần kiểm tra (1-12)") int month,
            @ToolParam(description = "Năm cần kiểm tra") int year,
            ToolContext toolContext
    ) {
        String userId = getUserId(toolContext);
        List<Budget> budgets = budgetRepository.findByUserIdAndMonthAndYear(userId, month, year);
        if (budgets.isEmpty()) {
            return String.format("Người dùng chưa đặt ngân sách nào trong tháng %d/%d.", month, year);
        }

        YearMonth ym = YearMonth.of(year, month);
        LocalDateTime start = ym.atDay(1).atStartOfDay();
        LocalDateTime end = ym.atEndOfMonth().atTime(23, 59, 59, 999999999);

        List<Transaction> txs = transactionRepository.findDashboardTransactionsBetween(userId, start, end);
        Map<String, BigDecimal> spentByCatId = new HashMap<>();
        for (Transaction tx : txs) {
            if (tx.getType() == TransactionType.EXPENSE && tx.getCategory() != null) {
                spentByCatId.merge(tx.getCategory().getId(), tx.getAmount(), BigDecimal::add);
            }
        }

        StringBuilder sb = new StringBuilder(String.format("Tình hình ngân sách tháng %d/%d:\n", month, year));
        for (Budget b : budgets) {
            BigDecimal spent = spentByCatId.getOrDefault(b.getCategory().getId(), BigDecimal.ZERO);
            BigDecimal limit = b.getAmount();
            double pct = limit.compareTo(BigDecimal.ZERO) > 0
                    ? spent.divide(limit, 4, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100)).doubleValue()
                    : 0;
            String status = pct >= 100 ? "ĐÃ VƯỢT NGÂN SÁCH" : (pct >= 80 ? "CẢNH BÁO SẮP ĐẦY" : "An toàn");
            sb.append(String.format("- %s: Đã tiêu %s / %s (%.1f%% - %s)\n",
                    b.getCategory().getName(), formatVnd(spent), formatVnd(limit), pct, status));
        }
        return sb.toString();
    }

    @Transactional(readOnly = true)
    @Tool(description = "Xem danh sách và tiến độ các mục tiêu tiết kiệm (Saving Goals) của người dùng")
    public String getSavingGoalsProgress(ToolContext toolContext) {
        String userId = getUserId(toolContext);
        List<SavingGoal> goals = savingGoalRepository.findByUserIdAndIsDeletedFalseOrderByCreatedAtDesc(userId);
        if (goals.isEmpty()) {
            return "Người dùng hiện chưa tạo mục tiêu tiết kiệm nào.";
        }

        StringBuilder sb = new StringBuilder("Tiến độ các mục tiêu tiết kiệm:\n");
        for (SavingGoal g : goals) {
            BigDecimal saved = g.getWallet().getBalance();
            BigDecimal target = g.getTargetAmount();
            double pct = target.compareTo(BigDecimal.ZERO) > 0
                    ? saved.divide(target, 4, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100)).doubleValue()
                    : 0;
            sb.append(String.format("- %s [%s]: %s / %s (%.1f%%)%s\n",
                    g.getName(),
                    g.getStatus().name(),
                    formatVnd(saved),
                    formatVnd(target),
                    pct,
                    g.getTargetDate() != null ? " - Hạn: " + g.getTargetDate() : ""));
        }
        return sb.toString();
    }

    @Tool(description = "Lấy danh sách tên các ví chi tiêu và tên danh mục Thu/Chi hiện có của người dùng để đối chiếu trước khi tạo bản nháp giao dịch")
    public String getAvailableCategoriesAndWallets(ToolContext toolContext) {
        String userId = getUserId(toolContext);
        List<String> walletNames = walletRepository.findByUserIdAndIsActiveTrue(userId).stream()
                .filter(w -> w.getType() != WalletType.SAVING)
                .map(Wallet::getName)
                .toList();
        List<Category> categories = categoryRepository.findAllAvailableCategories(userId);
        List<String> expenseCats = categories.stream()
                .filter(c -> c.getType() == CategoryType.EXPENSE)
                .map(Category::getName)
                .toList();
        List<String> incomeCats = categories.stream()
                .filter(c -> c.getType() == CategoryType.INCOME)
                .map(Category::getName)
                .toList();

        return String.format(
                "Ví khả dụng: %s\nDanh mục CHI (EXPENSE): %s\nDanh mục THU (INCOME): %s",
                walletNames, expenseCats, incomeCats
        );
    }

    @SuppressWarnings("unchecked")
    @Tool(description = "Chuẩn bị một bản nháp (Preview Draft) giao dịch Thu hoặc Chi để hiển thị thẻ xác nhận cho người dùng duyệt trước khi lưu. Công cụ này KHÔNG ghi trực tiếp vào cơ sở dữ liệu.")
    public String prepareTransactionDraft(
            @ToolParam(description = "Số tiền giao dịch (số dương, đơn vị VNĐ, ví dụ 55000)") BigDecimal amount,
            @ToolParam(description = "Loại giao dịch: chỉ nhận 'EXPENSE' hoặc 'INCOME'") String type,
            @ToolParam(description = "Tên ví thanh toán (ví dụ: Tiền mặt, Vietcombank). Nếu người dùng không nói rõ ví nào thì để trống hoặc chọn ví đầu tiên") String walletName,
            @ToolParam(description = "Tên danh mục phù hợp nhất (ví dụ: Ăn uống, Di chuyển, Tiền lương)") String categoryName,
            @ToolParam(description = "Ghi chú ngắn gọn cho giao dịch") String note,
            @ToolParam(description = "Thời gian giao dịch do người dùng nêu theo định dạng ISO 'yyyy-MM-ddTHH:mm:ss' (hoặc 'yyyy-MM-dd' nếu không rõ giờ). Để trống nếu người dùng không nhắc đến thời gian cụ thể.", required = false) String transactionDate,
            ToolContext toolContext
    ) {
        String userId = getUserId(toolContext);
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            return "Không thể tạo bản nháp: Số tiền phải lớn hơn 0.";
        }

        String normalizedType = type != null ? type.trim().toUpperCase() : "";
        if (!"EXPENSE".equals(normalizedType) && !"INCOME".equals(normalizedType)) {
            return "Không thể tạo bản nháp: Trợ lý chỉ hỗ trợ tạo bản nháp cho giao dịch Thu (INCOME) hoặc Chi (EXPENSE).";
        }

        List<Wallet> wallets = walletRepository.findByUserIdAndIsActiveTrue(userId).stream()
                .filter(w -> w.getType() != WalletType.SAVING)
                .toList();
        if (wallets.isEmpty()) {
            return "Không thể tạo bản nháp: Người dùng chưa có ví chi tiêu nào.";
        }

        Wallet targetWallet = matchWallet(wallets, walletName);
        if (targetWallet == null) {
            targetWallet = wallets.get(0);
        }

        CategoryType expectedCatType = "EXPENSE".equals(normalizedType) ? CategoryType.EXPENSE : CategoryType.INCOME;
        List<Category> categories = categoryRepository.findAllAvailableCategories(userId).stream()
                .filter(c -> c.getType() == expectedCatType)
                .toList();
        if (categories.isEmpty()) {
            return "Không thể tạo bản nháp: Không tìm thấy danh mục phù hợp.";
        }

        Category targetCategory = matchCategory(categories, categoryName);
        if (targetCategory == null) {
            targetCategory = categories.get(0);
        }

        boolean sufficientBalance = true;
        String warningMessage = null;
        if ("EXPENSE".equals(normalizedType) && targetWallet.getBalance().compareTo(amount) < 0) {
            sufficientBalance = false;
            warningMessage = String.format("Cảnh báo: Số dư hiện tại của ví '%s' (%s) đang nhỏ hơn số tiền chi (%s).",
                    targetWallet.getName(), formatVnd(targetWallet.getBalance()), formatVnd(amount));
        }

        LocalDateTime resolvedDate = parseDraftDateTime(transactionDate);
        TransactionDraftDto draft = TransactionDraftDto.builder()
                .type(normalizedType)
                .amount(amount)
                .walletId(targetWallet.getId())
                .walletName(targetWallet.getName())
                .categoryId(targetCategory.getId())
                .categoryName(targetCategory.getName())
                .note(note != null && !note.isBlank() ? note.trim() : targetCategory.getName())
                .transactionDate(resolvedDate.format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss")))
                .sufficientBalance(sufficientBalance)
                .warningMessage(warningMessage)
                .build();

        Object holderObj = toolContext.getContext().get("draftHolder");
        if (holderObj instanceof AtomicReference<?> ref) {
            ((AtomicReference<TransactionDraftDto>) ref).set(draft);
        }
        Object draftsHolderObj = toolContext.getContext().get("draftsHolder");
        if (draftsHolderObj instanceof List<?> list) {
            ((List<TransactionDraftDto>) list).add(draft);
        }

        return String.format(
                "Đã chuẩn bị thẻ xem trước giao dịch (chưa lưu vào DB):\n- Loại: %s\n- Số tiền: %s\n- Ví: %s\n- Danh mục: %s\n- Thời gian: %s\n- Ghi chú: %s%s\nHãy mời người dùng kiểm tra lại và bấm nút 'Xác nhận lưu' bên dưới.",
                "EXPENSE".equals(normalizedType) ? "Chi tiêu" : "Thu nhập",
                formatVnd(amount),
                targetWallet.getName(),
                targetCategory.getName(),
                resolvedDate.format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")),
                draft.getNote(),
                warningMessage != null ? "\n- " + warningMessage : ""
        );
    }

    private LocalDateTime parseDraftDateTime(String raw) {
        if (raw == null || raw.isBlank()) {
            return LocalDateTime.now();
        }
        String trimmed = raw.trim();
        DateTimeFormatter[] dateTimeFormatters = {
                DateTimeFormatter.ISO_LOCAL_DATE_TIME,
                DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm"),
                DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"),
                DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")
        };
        for (DateTimeFormatter fmt : dateTimeFormatters) {
            try {
                return LocalDateTime.parse(trimmed, fmt);
            } catch (DateTimeParseException ignored) {
                // Thử định dạng tiếp theo
            }
        }
        try {
            return LocalDate.parse(trimmed, DateTimeFormatter.ISO_LOCAL_DATE).atTime(LocalTime.now().withSecond(0).withNano(0));
        } catch (DateTimeParseException ignored) {
            return LocalDateTime.now();
        }
    }

    @Tool(description = "Tra cứu kiến thức quản lý tài chính cá nhân (quy tắc 50/30/20, quỹ khẩn cấp, chiến lược trả nợ) hoặc hướng dẫn sử dụng các tính năng của ứng dụng FinFlow từ Vector Database Qdrant")
    public String searchFinancialKnowledge(
            @ToolParam(description = "Câu hỏi hoặc chủ đề tài chính/hướng dẫn FinFlow cần tra cứu") String query
    ) {
        try {
            SearchRequest request = SearchRequest.builder()
                    .query(query)
                    .topK(3)
                    .similarityThreshold(0.5)
                    .filterExpression("scope == 'FINFLOW_KB'")
                    .build();

            List<Document> docs = vectorStore.similaritySearch(request);
            if (docs == null || docs.isEmpty()) {
                return "Không tìm thấy tài liệu chuyên sâu khớp trong kho tri thức FinFlow.";
            }

            StringBuilder sb = new StringBuilder("Tài liệu tham khảo từ Kho Tri thức FinFlow (Qdrant RAG):\n");
            for (Document doc : docs) {
                sb.append("---\n").append(doc.getText()).append("\n");
            }
            return sb.toString();
        } catch (Exception e) {
            log.warn("Qdrant similaritySearch failed: {}", e.getMessage());
            return "Kho tri thức Vector DB hiện tạm thời không khả dụng, hãy tư vấn bằng dữ liệu tài chính thực tế từ MySQL.";
        }
    }
    @Transactional(readOnly = true)
    @Tool(description = "Lấy danh sách toàn bộ khoản vay, thẻ tín dụng cá nhân, dư nợ còn lại, hạn mức khả dụng, lãi suất (%/năm), tiền lãi ước tính/tháng và trạng thái quá hạn để phân tích nợ hoặc tư vấn trả nợ")
    public String getDebtLoansOverview(ToolContext toolContext) {
        String userId = getUserId(toolContext);
        List<DebtLoan> loans = debtLoanRepository.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(userId);
        if(loans.isEmpty()){
            return "Người dùng hiện không có khoản vay hay thẻ tín dụng nào đang theo dõi.";
        }

        LocalDate today = LocalDate.now();
        BigDecimal totalRemaining = BigDecimal.ZERO;
        BigDecimal totalMonthlyInterest = BigDecimal.ZERO;
        BigDecimal totalAvailableCredit = BigDecimal.ZERO;

        StringBuilder details = new StringBuilder();
        for(DebtLoan loan : loans){
            BigDecimal remaining = loan.getRemainingAmount() != null ? loan.getRemainingAmount() : BigDecimal.ZERO;
            BigDecimal rate = loan.getInterestRate() != null ? loan.getInterestRate() : BigDecimal.ZERO;
            BigDecimal monthlyInterest = remaining.compareTo(BigDecimal.ZERO) > 0 && rate.compareTo(BigDecimal.ZERO) > 0
                    ? remaining.multiply(rate).divide(BigDecimal.valueOf(1200), 0, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            totalRemaining = totalRemaining.add(remaining);
            totalMonthlyInterest = totalMonthlyInterest.add(monthlyInterest);

            Wallet w = loan.getWallet();
            BigDecimal available = (w != null && Boolean.TRUE.equals(w.getIsActive())) ? w.getBalance() : BigDecimal.ZERO;

            totalAvailableCredit = totalAvailableCredit.add(available);

            boolean isOverdue = loan.getDueDate() != null
                    && today.isAfter(loan.getDueDate())
                    && remaining.compareTo(BigDecimal.ZERO) > 0;

            String statusLabel = remaining.compareTo(BigDecimal.ZERO) == 0
                    ? "Đã tất toán"
                    : (isOverdue ? "QUÁ HẠN" : "Đang hoạt động");

            String typeLabel = loan.getType() == DebtLoanType.CREDIT_LINE ? "Tín dụng quay vòng" : "Vay trả góp/cố định";

            details.append(String.format(
                    "- %s (%s | %s) [%s]: Dư nợ %s / Gốc-Hạn mức %s | Lãi suất: %.2f%%/năm (~%s/tháng) | Khả dụng ví: %s%s\n",
                    loan.getName(),
                    loan.getLenderName(),
                    typeLabel,
                    statusLabel,
                    formatVnd(remaining),
                    formatVnd(loan.getPrincipalAmount()),
                    rate.doubleValue(),
                    formatVnd(monthlyInterest),
                    formatVnd(available),
                    loan.getDueDate() != null ? " | Hạn: " + loan.getDueDate() : ""
            ));

        }
        return String.format(
                "Tổng quan Khoản vay & Tín dụng:\n- Tổng dư nợ còn phải trả: %s\n- Tổng lãi dự kiến/tháng: %s\n- Tổng hạn mức/tiền vay còn khả dụng: %s\nChi tiết từng khoản:\n%s",
                formatVnd(totalRemaining), formatVnd(totalMonthlyInterest), formatVnd(totalAvailableCredit), details
        );
    }
    @Transactional(readOnly = true)
    @Tool(description = "So sánh tổng thu nhập, chi tiêu và dòng tiền ròng của một tháng với tháng liền trước (tính % tăng/giảm) kèm Top 3 giao dịch chi tiêu lớn nhất trong tháng")
    public String getMonthOverMonthComparison(
            @ToolParam(description = "Tháng cần phân tích (1-12)") int month,
            @ToolParam(description = "Năm cần phân tích (ví dụ: 2026)") int year,
            ToolContext toolContext
    ) {
        String userId = getUserId(toolContext);
        YearMonth currentYm = YearMonth.of(year, month);
        YearMonth prevYm = currentYm.minusMonths(1);

        List<Transaction> currentTxs = transactionRepository.findDashboardTransactionsBetween(
                userId, currentYm.atDay(1).atStartOfDay(), currentYm.atEndOfMonth().atTime(23, 59, 59, 999999999));
        List<Transaction> prevTxs = transactionRepository.findDashboardTransactionsBetween(
                userId, prevYm.atDay(1).atStartOfDay(), prevYm.atEndOfMonth().atTime(23, 59, 59, 999999999));

        BigDecimal currIncome = BigDecimal.ZERO;
        BigDecimal currExpense = BigDecimal.ZERO;
        List<Transaction> expenseList = new ArrayList<>();
        for (Transaction tx : currentTxs) {
            if (tx.getType() == TransactionType.INCOME) {
                currIncome = currIncome.add(tx.getAmount());
            } else if (tx.getType() == TransactionType.EXPENSE) {
                currExpense = currExpense.add(tx.getAmount());
                expenseList.add(tx);
            }
        }

        BigDecimal prevIncome = BigDecimal.ZERO;
        BigDecimal prevExpense = BigDecimal.ZERO;
        for (Transaction tx : prevTxs) {
            if (tx.getType() == TransactionType.INCOME) {
                prevIncome = prevIncome.add(tx.getAmount());
            } else if (tx.getType() == TransactionType.EXPENSE) {
                prevExpense = prevExpense.add(tx.getAmount());
            }
        }

        expenseList.sort((a, b) -> b.getAmount().compareTo(a.getAmount()));
        StringBuilder top3 = new StringBuilder();
        int limit = Math.min(3, expenseList.size());
        for (int i = 0; i < limit; i++) {
            Transaction t = expenseList.get(i);
            String catName = t.getCategory() != null ? t.getCategory().getName() : "Chưa phân loại";
            String note = (t.getNote() != null && !t.getNote().isBlank()) ? t.getNote() : catName;
            top3.append(String.format("  %d. %s [%s]: %s (%s)\n",
                    i + 1, note, catName, formatVnd(t.getAmount()),
                    t.getTransactionDate().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"))));
        }
        if (top3.isEmpty()) {
            top3.append("  Chưa có giao dịch chi tiêu nào trong tháng.\n");
        }

        return String.format(
                "So sánh tháng %d/%d với tháng %d/%d:\n- Thu nhập: %s (tháng trước: %s, %s)\n- Chi tiêu: %s (tháng trước: %s, %s)\n- Dòng tiền ròng tháng này: %s\nTop %d khoản chi lớn nhất tháng %d/%d:\n%s",
                currentYm.getMonthValue(), currentYm.getYear(), prevYm.getMonthValue(), prevYm.getYear(),
                formatVnd(currIncome), formatVnd(prevIncome), formatGrowthText(prevIncome, currIncome),
                formatVnd(currExpense), formatVnd(prevExpense), formatGrowthText(prevExpense, currExpense),
                formatVnd(currIncome.subtract(currExpense)),
                limit, currentYm.getMonthValue(), currentYm.getYear(), top3
        );
    }
    @Transactional(readOnly = true)
    @Tool(description = "Lấy điểm Sức khỏe tài chính hiện tại (thang 100), xếp loại, độ bao phủ dữ liệu và điểm chi tiết từng tiêu chí trong 5 tiêu chí để giải thích và gợi ý cải thiện")
    public String getFinancialHealthAnalysis(
            @ToolParam(description = "Chỉ truyền true nếu người dùng nói rõ hiện không có nợ. Nếu chưa xác nhận thì để trống.", required = false) Boolean confirmNoDebt,
            ToolContext toolContext
    ) {
        String userId = getUserId(toolContext);
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        HealthResponse health = healthService.calculate(userId, today, Boolean.TRUE.equals(confirmNoDebt));

        StringBuilder sb = new StringBuilder();
        sb.append(String.format("Sức khỏe tài chính tạm tính đến %s:\n", today));
        if (health.getScore() == null) {
            sb.append("- Tổng điểm: chưa đủ dữ liệu để chấm.\n");
        } else {
            sb.append(String.format("- Tổng điểm: %d/100 (%s), làm tròn %d ÷ %d × 100.\n",
                    health.getScore(), health.getLevel(), health.getEarned(), health.getAvailable()));
        }
        sb.append(String.format("- Điểm đạt: %d/%d (Độ bao phủ dữ liệu: %d%%)\n",
                health.getEarned(), health.getAvailable(), health.getAvailable()));
        sb.append("- Chi tiết 5 tiêu chí:\n");
        for (HealthResponse.Criterion c : health.getCriteria()) {
            String points = c.available() > 0 ? "%d/%d điểm".formatted(c.earned(), c.available()) : "chưa chấm";
            sb.append(String.format("  • %s: %s (tối đa %d) — %s\n",
                    c.name(), points, c.weight(), c.detail()));
        }
        return sb.toString();
    }

    @Tool(description = "Kiểm tra danh mục chi tiêu tăng bất thường so với cùng kỳ và liệt kê tối đa 3 khoản chi lớn nhất tháng")
    public String detectSpendingAnomalies(ToolContext toolContext) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        var report = spendingAnomalyService.analyze(getUserId(toolContext), today);

        if (report.largestExpenses().isEmpty()) {
            return "Tháng này chưa có khoản chi theo danh mục để phân tích.";
        }

        var result = new StringBuilder("Phân tích chi tiêu đến ngày %s\n".formatted(report.through()));
        if (report.comparableCategories() == 0) {
            result.append("Chưa có dữ liệu cùng kỳ để đánh giá mức tăng.\n");
        } else if (report.anomalies().isEmpty()) {
            result.append("Chưa có danh mục nào vượt cả hai ngưỡng 20% và 100.000 ₫ trong phần có dữ liệu đối chiếu.\n");
        } else {
            report.anomalies().forEach(anomaly ->
                    result.append("- ").append(anomaly.summary()).append('\n'));
        }

        result.append("\nCác khoản chi lớn nhất tháng này\n");
        for (var expense : report.largestExpenses()) {
            result.append("- %s · %s · %s\n".formatted(
                    expense.description(), formatVnd(expense.amount()), expense.date()));
        }
        return result.toString();
    }

    @Transactional(readOnly = true)
    @Tool(description = "Phân tích hành vi và tần suất chi tiêu trong 30 ngày gần nhất (số lần chi, tổng tiền theo danh mục, chi cuối tuần vs ngày thường, hoặc lọc theo từ khóa như 'đặt đồ ăn', 'cà phê', 'grab')")
    public String analyzeSpendingBehavior(
            @ToolParam(description = "Từ khóa cụ thể muốn lọc trên danh mục/ghi chú (để trống nếu muốn phân tích tổng thể 30 ngày)", required = false) String keyword,
            ToolContext toolContext
    ) {
        String userId = getUserId(toolContext);
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        LocalDate start = today.minusDays(29);

        List<Transaction> txs = transactionRepository.findDashboardTransactionsBetween(
                userId, start.atStartOfDay(), today.atTime(23, 59, 59));

        String kw = keyword == null ? "" : keyword.trim().toLowerCase(Locale.ROOT);
        int kwCount = 0;
        BigDecimal kwTotal = BigDecimal.ZERO;

        Map<String, Integer> countByCat = new HashMap<>();
        Map<String, BigDecimal> sumByCat = new HashMap<>();
        BigDecimal weekendSum = BigDecimal.ZERO;
        BigDecimal weekdaySum = BigDecimal.ZERO;
        int totalCount = 0;

        for (Transaction tx : txs) {
            if (tx.getType() != TransactionType.EXPENSE) continue;
            totalCount++;
            String catName = tx.getCategory() != null ? tx.getCategory().getName() : "Khác";
            String note = tx.getNote() != null ? tx.getNote() : "";

            countByCat.merge(catName, 1, Integer::sum);
            sumByCat.merge(catName, tx.getAmount(), BigDecimal::add);

            DayOfWeek dow = tx.getTransactionDate().getDayOfWeek();
            if (dow == DayOfWeek.SATURDAY || dow == DayOfWeek.SUNDAY) {
                weekendSum = weekendSum.add(tx.getAmount());
            } else {
                weekdaySum = weekdaySum.add(tx.getAmount());
            }

            if (!kw.isEmpty() && (catName.toLowerCase(Locale.ROOT).contains(kw)
                    || note.toLowerCase(Locale.ROOT).contains(kw))) {
                kwCount++;
                kwTotal = kwTotal.add(tx.getAmount());
            }
        }

        if (totalCount == 0) {
            return "Trong 30 ngày qua chưa có giao dịch chi tiêu nào.";
        }

        StringBuilder sb = new StringBuilder(String.format("Hành vi chi tiêu 30 ngày gần nhất (%s đến %s):\n", start, today));
        if (!kw.isEmpty()) {
            BigDecimal avg = kwCount > 0
                    ? kwTotal.divide(BigDecimal.valueOf(kwCount), 0, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            sb.append(String.format("- Khớp từ khóa \"%s\": %d lần, tổng %s (TB %s/lần)\n",
                    keyword.trim(), kwCount, formatVnd(kwTotal), formatVnd(avg)));
        }

        List<Map.Entry<String, Integer>> topFreq = new ArrayList<>(countByCat.entrySet());
        topFreq.sort((a, b) -> b.getValue().compareTo(a.getValue()));
        sb.append("- Top danh mục chi thường xuyên nhất:\n");
        for (int i = 0; i < Math.min(5, topFreq.size()); i++) {
            String cat = topFreq.get(i).getKey();
            int c = topFreq.get(i).getValue();
            BigDecimal sum = sumByCat.getOrDefault(cat, BigDecimal.ZERO);
            BigDecimal avg = sum.divide(BigDecimal.valueOf(c), 0, RoundingMode.HALF_UP);
            sb.append(String.format("  • %s: %d lần, tổng %s (TB %s/lần)\n", cat, c, formatVnd(sum), formatVnd(avg)));
        }

        sb.append(String.format("- Phân bổ thời điểm: Ngày thường %s | Cuối tuần (T7–CN) %s",
                formatVnd(weekdaySum), formatVnd(weekendSum)));
        return sb.toString();
    }

    @Transactional(readOnly = true)
    @Tool(description = "Mô phỏng khoản mua vào ngày người dùng yêu cầu, so số dư có và không mua, kèm các kỳ trả nợ và khoản chi định kỳ trong kỳ dự báo")
    public String simulateLargePurchase(
            @ToolParam(description = "Tên khoản mua dự kiến (VD: Mua laptop, Đi du lịch)") String itemName,
            @ToolParam(description = "Số tiền dự kiến bằng VNĐ (số nguyên dương, VD: 20000000)") long amountVnd,
            @ToolParam(description = "Ngày mua dự kiến theo yyyy-MM-dd, giờ Việt Nam. Chỉ bỏ trống nếu người dùng không nêu ngày và chấp nhận mua hôm nay.", required = false) String purchaseDate,
            @ToolParam(description = "Số ngày dự báo: chỉ nhận 7, 30 hoặc 90 (mặc định 30)", required = false) Integer horizonDays,
            ToolContext toolContext
    ) {
        String userId = getUserId(toolContext);
        if (amountVnd <= 0 || amountVnd > 999_999_999_999_999L) {
            return "Số tiền mô phỏng phải là số nguyên dương, tối đa 15 chữ số.";
        }
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        LocalDate purchaseDay;
        try {
            purchaseDay = purchaseDate == null || purchaseDate.isBlank() ? today : LocalDate.parse(purchaseDate.trim());
        } catch (DateTimeParseException error) {
            return "Vui lòng cho biết ngày mua hợp lệ theo định dạng yyyy-MM-dd.";
        }
        if (purchaseDay.isBefore(today)) return "Ngày mua phải từ hôm nay trở đi.";
        if (purchaseDay.isAfter(today.plusDays(89))) return "Ngày mua nằm ngoài kỳ dự báo tối đa 90 ngày.";

        int days = horizonDays != null && Set.of(7, 30, 90).contains(horizonDays) ? horizonDays : 30;
        if (purchaseDay.isAfter(today.plusDays(days - 1L))) {
            days = purchaseDay.isAfter(today.plusDays(29)) ? 90 : 30;
        }
        String safeName = (itemName == null || itemName.isBlank()) ? "Khoản mua dự kiến" : itemName.trim();
        if (safeName.length() > 100) return "Tên khoản mua tối đa 100 ký tự.";

        ForecastRequest req = ForecastRequest.builder()
                .days(days)
                .livingCosts(true)
                .smoothSpikes(true)
                .savings(true)
                .expense(new ForecastRequest.Expense(safeName, purchaseDay, BigDecimal.valueOf(amountVnd)))
                .build();

        ForecastResponse res = forecastService.project(userId, today, req);
        ForecastResponse.Totals base = res.getBaseline();
        ForecastResponse.Totals proj = res.getProjected();
        ForecastResponse.Outflows out = res.getOutflows();

        StringBuilder sb = new StringBuilder();
        sb.append(String.format("Mô phỏng mua \"%s\" (%s) vào %s trong kỳ %d ngày (%s → %s):\n",
                safeName, formatVnd(BigDecimal.valueOf(amountVnd)), purchaseDay, days, res.getStart(), res.getEnd()));
        sb.append(String.format("- Số dư khả dụng hiện tại: %s\n", formatVnd(res.getOpening())));
        sb.append(String.format("- Số dư cuối kỳ nếu KHÔNG mua: %s\n", formatVnd(base.closing())));
        sb.append(String.format("- Số dư cuối kỳ nếu MUA: %s\n", formatVnd(proj.closing())));
        res.getDays().stream().filter(day -> day.date().equals(purchaseDay)).findFirst().ifPresent(day ->
                sb.append(String.format("- Số dư cuối ngày mua: %s nếu mua, %s nếu không mua.\n",
                        formatVnd(day.balance()), formatVnd(day.baseline()))));
        sb.append(String.format("- Các khoản chi dự kiến trong %d ngày: Sinh hoạt %s | Định kỳ %s | Khoản vay %s | Góp tiết kiệm %s\n",
                days, formatVnd(out.living()), formatVnd(out.recurring()),
                formatVnd(out.loans()), formatVnd(out.savings())));
        sb.append(String.format("- Hạn mức chi tiêu còn lại mỗi ngày sau khi mua: %s/ngày\n",
                formatVnd(proj.dailyAllowance())));
        if (proj.firstShortfall() != null) {
            sb.append(String.format("- CẢNH BÁO THIẾU HỤT DÒNG TIỀN: Có nguy cơ âm quỹ từ ngày %s, mức thiếu hụt tối đa %s.\n",
                    proj.firstShortfall(), formatVnd(proj.maxShortfall())));
        } else {
            sb.append("- Nguy cơ thiếu hụt dòng tiền: Không bị âm quỹ trong kỳ dự báo.\n");
        }
        if (base.firstShortfall() != null) {
            sb.append("- Kịch bản chưa mua cũng có nguy cơ thiếu hụt từ ngày ").append(base.firstShortfall()).append(".\n");
        }

        int paymentCount = 0;
        for (var day : res.getDays()) {
            for (var entry : day.entries()) {
                if (entry.amount().signum() >= 0 || !Set.of("RECURRING", "LOAN").contains(entry.kind())) continue;
                if (paymentCount++ == 0) sb.append("Lịch các khoản phải trả dự kiến\n");
                if (paymentCount <= 15) {
                    sb.append("- %s · %s · %s\n".formatted(day.date(), entry.name(), formatVnd(entry.amount().abs())));
                }
            }
        }
        if (paymentCount > 15) sb.append("- Còn ").append(paymentCount - 15).append(" khoản trong kỳ.\n");
        if (!res.getNotices().isEmpty()) {
            sb.append("Lưu ý về dữ liệu dự báo\n");
            res.getNotices().forEach(notice -> sb.append("- ").append(notice).append('\n'));
        }
        return sb.toString();
    }

    @Transactional(readOnly = true)
    @Tool(description = "Tạo báo cáo tài chính tổng kết tháng tự động gồm thu chi, so sánh tháng trước, danh mục chi mạnh nhất, tiến độ ngân sách, mục tiêu tiết kiệm và sức khỏe tài chính")
    public String generateMonthlyFinancialReport(
            @ToolParam(description = "Tháng cần tổng kết (1-12)") int month,
            @ToolParam(description = "Năm cần tổng kết (VD: 2026)") int year,
            ToolContext toolContext
    ) {
        if (month < 1 || month > 12 || year < 1 || year > 9999) {
            return "Tháng hoặc năm cần tổng kết không hợp lệ.";
        }
        var requestedMonth = YearMonth.of(year, month);
        var saved = monthlyReportService.findSaved(getUserId(toolContext), requestedMonth);
        if (saved.isPresent()) {
            return "Bản tổng kết đã chốt kỳ " + requestedMonth
                    + ". Dùng dữ liệu sau để diễn giải. Giá trị null biểu thị thiếu dữ liệu. "
                    + "Bản này chưa có số liệu tiến độ tiết kiệm tại ngày chốt.\n" + saved.get();
        }
        StringBuilder sb = new StringBuilder();
        sb.append(String.format("=== BÁO CÁO TÀI CHÍNH THÁNG %d/%d ===\n\n", month, year));
        sb.append(getMonthOverMonthComparison(month, year, toolContext)).append("\n\n");
        sb.append(getCategoryExpenseBreakdown(month, year, toolContext)).append("\n");
        sb.append(getBudgetStatus(month, year, toolContext)).append("\n");
        sb.append("\nTiến độ mục tiêu tiết kiệm hiện tại\n")
                .append(getSavingGoalsProgress(toolContext)).append("\n");
        if (YearMonth.now(ZoneId.of("Asia/Ho_Chi_Minh")).equals(requestedMonth)) {
            sb.append(getFinancialHealthAnalysis(null, toolContext));
        } else {
            sb.append("FinFlow chưa có điểm sức khỏe tài chính đã lưu cho kỳ này.");
        }
        return sb.toString();
    }

    private String formatGrowthText(BigDecimal prev, BigDecimal curr) {
        if (prev.compareTo(BigDecimal.ZERO) == 0) {
            return curr.compareTo(BigDecimal.ZERO) > 0 ? "tăng mới so với 0 đ" : "không đổi (0%)";
        }
        double pct = curr.subtract(prev)
                .divide(prev, 4, RoundingMode.HALF_UP)
                .multiply(BigDecimal.valueOf(100))
                .setScale(1, RoundingMode.HALF_UP)
                .doubleValue();
        return pct >= 0 ? String.format("tăng +%.1f%%", pct) : String.format("giảm %.1f%%", Math.abs(pct));
    }

    private Wallet matchWallet(List<Wallet> wallets, String walletName) {
        if (walletName == null || walletName.isBlank()) return null;
        String query = walletName.trim().toLowerCase();
        return wallets.stream()
                .filter(w -> w.getName().equalsIgnoreCase(query))
                .findFirst()
                .orElseGet(() -> wallets.stream()
                        .filter(w -> w.getName().toLowerCase().contains(query) || query.contains(w.getName().toLowerCase()))
                        .findFirst()
                        .orElse(null));
    }

    private Category matchCategory(List<Category> categories, String categoryName) {
        if (categoryName == null || categoryName.isBlank()) return null;
        String query = categoryName.trim().toLowerCase();
        return categories.stream()
                .filter(c -> c.getName().equalsIgnoreCase(query))
                .findFirst()
                .orElseGet(() -> categories.stream()
                        .filter(c -> c.getName().toLowerCase().contains(query) || query.contains(c.getName().toLowerCase()))
                        .findFirst()
                        .orElse(null));
    }
}
