package org.example.backend.service.debt;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.dto.request.debt.DebtLoanRequest;
import org.example.backend.dto.request.debt.DebtLoanUpdateRequest;
import org.example.backend.dto.request.debt.DebtRepaymentRequest;
import org.example.backend.dto.response.debt.DebtLoanDetailResponse;
import org.example.backend.dto.response.debt.DebtLoanResponse;
import org.example.backend.dto.response.debt.DebtLoanSummaryResponse;
import org.example.backend.dto.response.debt.DebtRepaymentResponse;
import org.example.backend.entity.Category;
import org.example.backend.entity.Transaction;
import org.example.backend.entity.User.User;
import org.example.backend.entity.Wallet;
import org.example.backend.entity.debt.DebtLoan;
import org.example.backend.entity.debt.DebtRepayment;
import org.example.backend.enums.DebtLoanStatus;
import org.example.backend.enums.DebtLoanType;
import org.example.backend.enums.TransactionType;
import org.example.backend.enums.WalletType;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.categories.CategoryRepository;
import org.example.backend.repository.debt.DebtLoanRepository;
import org.example.backend.repository.debt.DebtRepaymentRepository;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.Objects;
import java.util.List;

@Service
@Slf4j
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class DebtLoanService {

    DebtLoanRepository debtLoanRepository;
    DebtRepaymentRepository debtRepaymentRepository;
    WalletRepository walletRepository;
    TransactionRepository transactionRepository;
    CategoryRepository categoryRepository;
    AuthenticationService authenticationService;

    @Transactional
    public DebtLoanResponse createDebtLoan(DebtLoanRequest request) {
        validatePaymentDates(request.getNextPaymentDate(), request.getDueDate());
        User user = authenticationService.getUserByContext();
        String trimmedName = request.getName().trim();

        if (debtLoanRepository.existsByUserIdAndNameIgnoreCaseAndIsActiveTrue(user.getId(), trimmedName)) {
            throw new AppException(ErrorCode.DEBT_LOAN_NAME_EXISTED);
        }
        if (walletRepository.existsByUserIdAndNameIgnoreCaseAndIsActiveTrue(user.getId(), trimmedName)) {
            throw new AppException(ErrorCode.WALLET_NAME_EXISTED);
        }

        BigDecimal principal = request.getPrincipalAmount();
        BigDecimal initialRemaining;
        boolean disburseToWallet;
        Wallet creditWallet = null;
        Wallet disbursementWallet = null;

        if (request.getType() == DebtLoanType.CREDIT_LINE) {
            initialRemaining = request.getInitialRemainingAmount() != null ? request.getInitialRemainingAmount() : BigDecimal.ZERO;
            if (initialRemaining.compareTo(principal) > 0) {
                throw new AppException(ErrorCode.INITIAL_DEBT_EXCEEDS_LIMIT);
            }
            disburseToWallet = true;
            creditWallet = Wallet.builder()
                    .user(user)
                    .name(trimmedName)
                    .type(WalletType.CREDIT)
                    .balance(principal.subtract(initialRemaining))
                    .currency("VND")
                    .includeInTotal(false)
                    .isActive(true)
                    .build();
            creditWallet = walletRepository.save(creditWallet);
        } else {
            disburseToWallet = !Boolean.FALSE.equals(request.getDisburseToWallet());
            initialRemaining = request.getInitialRemainingAmount() != null ? request.getInitialRemainingAmount() : principal;
            if (initialRemaining.compareTo(principal) > 0) {
                throw new AppException(ErrorCode.INITIAL_DEBT_EXCEEDS_LIMIT);
            }
            if (disburseToWallet && initialRemaining.compareTo(BigDecimal.ZERO) > 0) {
                if (request.getDisbursementWalletId() == null || request.getDisbursementWalletId().isBlank()) {
                    throw new AppException(ErrorCode.DISBURSEMENT_WALLET_REQUIRED);
                }
                disbursementWallet = walletRepository.findByIdAndUserIdAndIsActiveTrue(request.getDisbursementWalletId(), user.getId())
                        .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));
                if (disbursementWallet.getType() == WalletType.CREDIT || disbursementWallet.getType() == WalletType.SAVING) {
                    throw new AppException(ErrorCode.DISBURSEMENT_WALLET_INVALID);
                }
                disbursementWallet.credit(initialRemaining);
                walletRepository.save(disbursementWallet);

                transactionRepository.save(Transaction.builder()
                        .user(user)
                        .wallet(disbursementWallet)
                        .amount(initialRemaining)
                        .type(TransactionType.TRANSFER)
                        .transactionDate(LocalDateTime.now())
                        .note("Giải ngân khoản vay: " + trimmedName)
                        .balanceAfter(disbursementWallet.getBalance())
                        .build());
            }
        }

        DebtLoanStatus status = initialRemaining.compareTo(BigDecimal.ZERO) == 0 && request.getType() == DebtLoanType.TERM_LOAN ? DebtLoanStatus.PAID : DebtLoanStatus.ACTIVE;

        DebtLoan loan = DebtLoan.builder()
                .user(user)
                .wallet(creditWallet)
                .disbursementWallet(disbursementWallet)
                .name(trimmedName)
                .lenderName(request.getLenderName().trim())
                .type(request.getType())
                .principalAmount(principal)
                .remainingAmount(initialRemaining)
                .interestRate(request.getInterestRate() != null ? request.getInterestRate() : BigDecimal.ZERO)
                .disburseToWallet(disburseToWallet)
                .status(status)
                .monthlyPayment(request.getMonthlyPayment())
                .nextPaymentDate(request.getNextPaymentDate())
                .installmentDay(request.getNextPaymentDate() == null ? null : request.getNextPaymentDate().getDayOfMonth())
                .dueDate(request.getDueDate())
                .note(blankToNull(request.getNote()))
                .bankName(blankToNull(request.getBankName()))
                .bankAccount(blankToNull(request.getBankAccount()))
                .bankAccountName(blankToNull(request.getBankAccountName()))
                .isActive(true)
                .build();
        DebtLoan saved = debtLoanRepository.save(loan);

        log.info("User {} created {} loan '{}'", user.getUsername(), saved.getType(), saved.getName());
        return toResponse(saved, LocalDate.now());
    }

    public DebtLoanSummaryResponse getSummary() {
        User user = authenticationService.getUserByContext();

        List<DebtLoan> loans = debtLoanRepository.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(user.getId());
        BigDecimal totalRemaining = BigDecimal.ZERO;
        BigDecimal totalPrincipalOrLimit = BigDecimal.ZERO;
        BigDecimal totalAvailableCredit = BigDecimal.ZERO;
        BigDecimal totalMonthlyInterest = BigDecimal.ZERO;
        long activeCount = 0;
        long overdueCount = 0;
        LocalDate today = LocalDate.now();

        for (DebtLoan loan : loans) {
            totalPrincipalOrLimit = totalPrincipalOrLimit.add(loan.getPrincipalAmount());
            totalRemaining = totalRemaining.add(loan.getRemainingAmount());
            totalMonthlyInterest = totalMonthlyInterest.add(calculateMonthlyInterest(loan));
            Wallet loanWallet = loan.getWallet();
            if (loanWallet != null && Boolean.TRUE.equals(loanWallet.getIsActive())) {
                totalAvailableCredit = totalAvailableCredit.add(loanWallet.getBalance());
            }
            if (loan.getRemainingAmount().compareTo(BigDecimal.ZERO) > 0) {
                activeCount++;
                if (isOverdue(loan, today)) {
                    overdueCount++;
                }
            }
        }
        return DebtLoanSummaryResponse.builder()
                .totalRemainingDebt(totalRemaining)
                .totalPrincipalOrLimit(totalPrincipalOrLimit)
                .totalAvailableCredit(totalAvailableCredit)
                .estimatedMonthlyInterest(totalMonthlyInterest)
                .activeCount(activeCount)
                .overdueCount(overdueCount)
                .build();
    }

    public List<DebtLoanResponse> getMyDebtLoans(DebtLoanType type, DebtLoanStatus status, String search) {
        User user = authenticationService.getUserByContext();
        List<DebtLoan> loans = debtLoanRepository.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(user.getId());

        LocalDate today = LocalDate.now();
        String keyword = search != null ? search.trim().toLowerCase() : "";
        return loans.stream()
                .filter(l -> type == null || l.getType() == type)
                .filter(l -> status == null || resolveActualStatus(l, today) == status)
                .filter(l -> keyword.isEmpty()
                        || l.getName().toLowerCase().contains(keyword)
                        || l.getLenderName().toLowerCase().contains(keyword))
                .map(l -> toResponse(l, today))
                .toList();
    }

    public DebtLoanDetailResponse getDebtLoanDetail(String id) {
        User user = authenticationService.getUserByContext();
        DebtLoan loan = debtLoanRepository.findByIdAndUserIdAndIsActiveTrue(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.DEBT_LOAN_NOT_FOUND));

        List<DebtRepaymentResponse> repayments = debtRepaymentRepository.findByDebtLoanIdOrderByRepaymentDateDesc(id)
                .stream()
                .map(r -> DebtRepaymentResponse.builder()
                        .id(r.getId())
                        .debtLoanId(loan.getId())
                        .principalPaid(r.getPrincipalPaid())
                        .interestPaid(r.getInterestPaid())
                        .totalPaid(r.getTotalPaid())
                        .walletId(r.getWalletId())
                        .walletName(r.getWalletName())
                        .paymentMethod(r.getPaymentMethod())
                        .repaymentDate(r.getRepaymentDate())
                        .note(r.getNote())
                        .createdAt(r.getCreatedAt())
                        .build())
                .toList();

        return DebtLoanDetailResponse.builder()
                .debtLoan(toResponse(loan, LocalDate.now()))
                .repayments(repayments)
                .vietQrUrl(buildVietQrUrl(loan, user))
                .build();
    }

    @Transactional
    public DebtLoanResponse updateDebtLoan(String id, DebtLoanUpdateRequest request) {
        User user = authenticationService.getUserByContext();
        DebtLoan loan = debtLoanRepository.findByIdAndUserIdForUpdate(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.DEBT_LOAN_NOT_FOUND));
        Wallet wallet = loan.getWallet();

        if (request.getName() != null && !request.getName().isBlank()) {
            String newName = request.getName().trim();
            if (!newName.equalsIgnoreCase(loan.getName())
                    && debtLoanRepository.existsByUserIdAndNameIgnoreCaseAndIsActiveTrue(user.getId(), newName)) {
                throw new AppException(ErrorCode.DEBT_LOAN_NAME_EXISTED);
            }
            loan.setName(newName);
            if (wallet != null) {
                wallet.setName(newName);
            }
        }
        if (request.getLenderName() != null && !request.getLenderName().isBlank()) {
            loan.setLenderName(request.getLenderName().trim());
        }
        if (request.getPrincipalAmount() != null && loan.getType() == DebtLoanType.CREDIT_LINE) {
            BigDecimal newLimit = request.getPrincipalAmount();
            if (newLimit.compareTo(loan.getRemainingAmount()) < 0) {
                throw new AppException(ErrorCode.CANNOT_REDUCE_LIMIT_BELOW_DEBT);
            }
            loan.setPrincipalAmount(newLimit);
            if (wallet != null) {
                wallet.setBalance(newLimit.subtract(loan.getRemainingAmount()));
            }
        }
        if (request.getInterestRate() != null) {
            loan.setInterestRate(request.getInterestRate());
        }
        if (request.isClearMonthlyPayment() || request.getMonthlyPayment() != null) {
            loan.setMonthlyPayment(request.isClearMonthlyPayment() ? null : request.getMonthlyPayment());
        }
        if (request.getDueDate() != null) {
            loan.setDueDate(request.getDueDate());
        }
        if (request.isClearNextPaymentDate() || request.getNextPaymentDate() != null) {
            var next = request.isClearNextPaymentDate() ? null : request.getNextPaymentDate();
            if (!Objects.equals(loan.getNextPaymentDate(), next)) setInstallmentDate(loan, next);
        }
        validatePaymentDates(loan.getNextPaymentDate(), loan.getDueDate());
        if (request.getNote() != null) {
            loan.setNote(blankToNull(request.getNote()));
        }
        if (request.getBankName() != null) {
            loan.setBankName(blankToNull(request.getBankName()));
        }
        if (request.getBankAccount() != null) {
            loan.setBankAccount(blankToNull(request.getBankAccount()));
        }
        if (request.getBankAccountName() != null) {
            loan.setBankAccountName(blankToNull(request.getBankAccountName()));
        }

        if (wallet != null) {
            walletRepository.save(wallet);
        }
        return toResponse(debtLoanRepository.save(loan), LocalDate.now());
    }

    @Transactional
    public DebtRepaymentResponse recordRepayment(String debtLoanId, DebtRepaymentRequest request) {
        User user = authenticationService.getUserByContext();

        DebtLoan loan = debtLoanRepository.findByIdAndUserIdForUpdate(debtLoanId, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.DEBT_LOAN_NOT_FOUND));

        BigDecimal principalPaid = request.getPrincipalPaid() != null ? request.getPrincipalPaid() : BigDecimal.ZERO;
        BigDecimal interestPaid = request.getInterestPaid() != null ? request.getInterestPaid() : BigDecimal.ZERO;
        BigDecimal totalPaid = principalPaid.add(interestPaid);

        if (totalPaid.compareTo(BigDecimal.ZERO) <= 0) {
            throw new AppException(ErrorCode.REPAYMENT_AMOUNT_REQUIRED);
        }
        if (principalPaid.compareTo(loan.getRemainingAmount()) > 0) {
            throw new AppException(ErrorCode.INVALID_REPAYMENT_AMOUNT);
        }
        var now = LocalDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        var repDate = request.getRepaymentDate() != null ? request.getRepaymentDate() : now;
        var installmentDate = request.getInstallmentDate();
        if (installmentDate != null) {
            if (!installmentDate.equals(loan.getNextPaymentDate())
                    || DebtInstallmentSchedule.currentRemaining(loan) == null) {
                throw new AppException(ErrorCode.DEBT_INSTALLMENT_CHANGED);
            }
            if (repDate.isAfter(now)) throw new AppException(ErrorCode.DEBT_REPAYMENT_IN_FUTURE);
        }

        Wallet paymentWallet = walletRepository.findByIdAndUserIdAndIsActiveTrue(request.getPaymentWalletId(), user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));
        if (loan.getWallet() != null && paymentWallet.getId().equals(loan.getWallet().getId())) {
            throw new AppException(ErrorCode.SAME_WALLET_TRANSFER);
        }
        paymentWallet.requireNonCreditWallet();
        // Kiểm tra đủ tổng tiền thanh toán (Gốc + Lãi) trước khi trừ ví
        paymentWallet.debit(totalPaid);
        walletRepository.save(paymentWallet);

        String method = request.getPaymentMethod() != null && !request.getPaymentMethod().isBlank()
                ? request.getPaymentMethod().trim()
                : "BANK_TRANSFER";
        String customNote = blankToNull(request.getNote());

        Wallet loanWallet = loan.getWallet();

        // 1. Hạch toán Trả Gốc = TRANSFER (tránh tính trùng vào Chi tiêu tháng)
        // Ghi gốc là chuyển khoản để tránh tính trùng chi tiêu.
        if (principalPaid.signum() > 0) {
            BigDecimal newRemaining = loan.getRemainingAmount().subtract(principalPaid);
            loan.setRemainingAmount(newRemaining);

            if (newRemaining.signum() == 0) {
                loan.setStatus(DebtLoanStatus.PAID);
            }

            Wallet destinationWallet = null;
            if (loan.getType() == DebtLoanType.CREDIT_LINE) {
                destinationWallet = loanWallet;
                loanWallet.setBalance(loan.getPrincipalAmount().subtract(newRemaining));
                walletRepository.save(loanWallet);
            }

            transactionRepository.save(Transaction.builder()
                    .user(user)
                    .wallet(paymentWallet)
                    .destinationWallet(destinationWallet)
                    .amount(principalPaid)
                    .type(TransactionType.TRANSFER)
                    .transactionDate(repDate)
                    .note(customNote != null ? "[Trả gốc] " + customNote : "Trả nợ gốc: " + loan.getName())
                    .balanceAfter(paymentWallet.getBalance().add(interestPaid))
                    .build());
        } else {
            // Khoản vay cố định: trả gốc = giảm công nợ (TRANSFER, không tính vào chi tiêu tháng)
            transactionRepository.save(Transaction.builder()
                    .user(user)
                    .wallet(paymentWallet)
                    .amount(principalPaid)
                    .type(TransactionType.TRANSFER)
                    .transactionDate(repDate)
                    .note(customNote != null ? "[Trả gốc] " + customNote : "Trả nợ gốc: " + loan.getName())
                    .balanceAfter(paymentWallet.getBalance().add(interestPaid))
                    .build());

        }
        // 2. Hạch toán Trả Lãi = EXPENSE (danh mục "Trả lãi vay")
        if (interestPaid.compareTo(BigDecimal.ZERO) > 0) {
            Category interestCategory = categoryRepository.findByNameAndIsDefaultTrue("Trả lãi vay").orElse(null);
            transactionRepository.save(Transaction.builder()
                    .user(user)
                    .wallet(paymentWallet)
                    .category(interestCategory)
                    .amount(interestPaid)
                    .type(TransactionType.EXPENSE)
                    .transactionDate(repDate)
                    .note(customNote != null ? "[Trả lãi] " + customNote : "Trả lãi vay: " + loan.getName())
                    .balanceAfter(paymentWallet.getBalance())
                    .build());
        }

        if (loan.getRemainingAmount().signum() == 0) {
            setInstallmentDate(loan, null);
        } else if (installmentDate != null) {
            applyInstallmentPayment(loan, totalPaid);
        }

        DebtRepayment savedRepayment = debtRepaymentRepository.save(DebtRepayment.builder()
                .debtLoan(loan)
                .principalPaid(principalPaid)
                .interestPaid(interestPaid)
                .totalPaid(totalPaid)
                .walletId(paymentWallet.getId())
                .walletName(paymentWallet.getName())
                .repaymentDate(repDate)
                .paymentMethod(method)
                .note(customNote)
                .build());

        debtLoanRepository.save(loan);

        return DebtRepaymentResponse.builder()
                .id(savedRepayment.getId())
                .debtLoanId(loan.getId())
                .principalPaid(principalPaid)
                .interestPaid(interestPaid)
                .totalPaid(totalPaid)
                .remainingAmountAfter(loan.getRemainingAmount())
                .availableLimitAfter(loanWallet != null && Boolean.TRUE.equals(loanWallet.getIsActive()) ? loanWallet.getBalance() : BigDecimal.ZERO)
                .walletId(paymentWallet.getId())
                .walletName(paymentWallet.getName())
                .paymentMethod(method)
                .repaymentDate(repDate)
                .note(savedRepayment.getNote())
                .createdAt(savedRepayment.getCreatedAt())
                .build();
    }

    @Transactional
    public void deleteDebtLoan(String id) {
        User user = authenticationService.getUserByContext();
        DebtLoan loan = debtLoanRepository.findByIdAndUserIdAndIsActiveTrue(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.DEBT_LOAN_NOT_FOUND));

        loan.setIsActive(false);
        debtLoanRepository.save(loan);

        Wallet wallet = loan.getWallet();
        if (wallet != null && Boolean.TRUE.equals(wallet.getIsActive())) {
            wallet.setIsActive(false);
            walletRepository.save(wallet);
        }
    }

    private String buildVietQrUrl(DebtLoan loan, User user) {
        if (loan.getBankName() == null || loan.getBankAccount() == null
                || loan.getRemainingAmount().compareTo(BigDecimal.ZERO) <= 0) {
            return null;
        }
        String payerName = (user.getFull_name() != null && !user.getFull_name().isBlank())
                ? user.getFull_name() : user.getUsername();
        String addInfo = payerName + " tra no " + loan.getName();
        String encodedNote = URLEncoder.encode(addInfo, StandardCharsets.UTF_8);
        String encodedName = loan.getBankAccountName() != null
                ? URLEncoder.encode(loan.getBankAccountName(), StandardCharsets.UTF_8) : "";

        return String.format("https://img.vietqr.io/image/%s-%s-compact2.png?amount=%s&addInfo=%s&accountName=%s",
                loan.getBankName().trim(),
                loan.getBankAccount().trim(),
                loan.getRemainingAmount().toBigInteger().toString(),
                encodedNote,
                encodedName);
    }

    private DebtLoanStatus resolveActualStatus(DebtLoan loan, LocalDate today) {
        if (loan.getRemainingAmount().compareTo(BigDecimal.ZERO) == 0) {
            return DebtLoanStatus.PAID;
        }
        return isOverdue(loan, today) ? DebtLoanStatus.OVERDUE : DebtLoanStatus.ACTIVE;
    }


    private boolean isOverdue(DebtLoan loan, LocalDate today) {
        return loan.getDueDate() != null
                && today.isAfter(loan.getDueDate())
                && loan.getRemainingAmount().compareTo(BigDecimal.ZERO) > 0;
    }

    private BigDecimal calculateMonthlyInterest(DebtLoan loan) {
        if (loan.getRemainingAmount().compareTo(BigDecimal.ZERO) <= 0
                || loan.getInterestRate() == null
                || loan.getInterestRate().compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }
        return loan.getRemainingAmount()
                .multiply(loan.getInterestRate())
                .divide(BigDecimal.valueOf(1200), 0, RoundingMode.HALF_UP);
    }

    private DebtLoanResponse toResponse(DebtLoan loan, LocalDate today) {
        Wallet wallet = loan.getWallet();
        boolean overdue = isOverdue(loan, today);
        return DebtLoanResponse.builder()
                .id(loan.getId())
                .walletId(wallet != null ? wallet.getId() : null)
                .walletName(wallet != null ? wallet.getName() : null)
                .walletActive(wallet != null && Boolean.TRUE.equals(wallet.getIsActive()))
                .name(loan.getName())
                .lenderName(loan.getLenderName())
                .type(loan.getType())
                .principalAmount(loan.getPrincipalAmount())
                .remainingAmount(loan.getRemainingAmount())
                .availableLimit(wallet != null && Boolean.TRUE.equals(wallet.getIsActive()) ? wallet.getBalance() : BigDecimal.ZERO)
                .interestRate(loan.getInterestRate())
                .estimatedMonthlyInterest(calculateMonthlyInterest(loan))
                .disburseToWallet(loan.getDisburseToWallet())
                .status(resolveActualStatus(loan, today))
                .monthlyPayment(loan.getMonthlyPayment())
                .nextPaymentDate(loan.getNextPaymentDate())
                .currentInstallmentRemaining(DebtInstallmentSchedule.currentRemaining(loan))
                .dueDate(loan.getDueDate())
                .note(loan.getNote())
                .bankName(loan.getBankName())
                .bankAccount(loan.getBankAccount())
                .bankAccountName(loan.getBankAccountName())
                .disbursementWalletId(loan.getDisbursementWallet() != null ? loan.getDisbursementWallet().getId() : null)
                .disbursementWalletName(loan.getDisbursementWallet() != null ? loan.getDisbursementWallet().getName() : null)
                .overdue(overdue)
                .createdAt(loan.getCreatedAt())
                .build();
    }

    private String blankToNull(String value) {
        return (value != null && !value.isBlank()) ? value.trim() : null;
    }

    private static void validatePaymentDates(LocalDate nextPaymentDate, LocalDate dueDate) {
        if (nextPaymentDate != null && dueDate != null && nextPaymentDate.isAfter(dueDate)) {
            throw new AppException(ErrorCode.DEBT_PAYMENT_DATE_INVALID);
        }
    }

    private static void setInstallmentDate(DebtLoan loan, LocalDate date) {
        loan.setNextPaymentDate(date);
        loan.setInstallmentDay(date == null ? null : date.getDayOfMonth());
        loan.setInstallmentPaid(BigDecimal.ZERO);
    }

    private static void applyInstallmentPayment(DebtLoan loan, BigDecimal totalPaid) {
        var applied = DebtInstallmentSchedule.paid(loan).add(totalPaid);
        if (applied.compareTo(loan.getMonthlyPayment()) < 0) {
            loan.setInstallmentPaid(applied);
            return;
        }

        int anchor = DebtInstallmentSchedule.anchor(loan);
        var nextMonth = YearMonth.from(loan.getNextPaymentDate()).plusMonths(1);
        var nextDate = DebtInstallmentSchedule.dateInMonth(nextMonth, anchor);
        if (loan.getDueDate() != null && nextDate.isAfter(loan.getDueDate())) {
            setInstallmentDate(loan, null);
        } else {
            loan.setInstallmentDay(anchor);
            loan.setInstallmentPaid(BigDecimal.ZERO);
            loan.setNextPaymentDate(nextDate);
        }
    }
}
