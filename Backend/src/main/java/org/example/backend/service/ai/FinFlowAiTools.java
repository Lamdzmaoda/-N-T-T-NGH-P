package org.example.backend.service.ai;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.dto.response.ai.TransactionDraftDto;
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
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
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

        TransactionDraftDto draft = TransactionDraftDto.builder()
                .type(normalizedType)
                .amount(amount)
                .walletId(targetWallet.getId())
                .walletName(targetWallet.getName())
                .categoryId(targetCategory.getId())
                .categoryName(targetCategory.getName())
                .note(note != null && !note.isBlank() ? note.trim() : targetCategory.getName())
                .transactionDate(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss")))
                .sufficientBalance(sufficientBalance)
                .warningMessage(warningMessage)
                .build();

        Object holderObj = toolContext.getContext().get("draftHolder");
        if (holderObj instanceof AtomicReference<?> ref) {
            ((AtomicReference<TransactionDraftDto>) ref).set(draft);
        }

        return String.format(
                "Đã chuẩn bị thẻ xem trước giao dịch (chưa lưu vào DB):\n- Loại: %s\n- Số tiền: %s\n- Ví: %s\n- Danh mục: %s\n- Ghi chú: %s%s\nHãy mời người dùng kiểm tra lại và bấm nút 'Xác nhận lưu' bên dưới.",
                "EXPENSE".equals(normalizedType) ? "Chi tiêu" : "Thu nhập",
                formatVnd(amount),
                targetWallet.getName(),
                targetCategory.getName(),
                draft.getNote(),
                warningMessage != null ? "\n- " + warningMessage : ""
        );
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