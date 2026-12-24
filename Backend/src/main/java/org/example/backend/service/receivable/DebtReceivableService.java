package org.example.backend.service.receivable;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.dto.request.receivable.DebtReceivableRepaymentRequest;
import org.example.backend.dto.request.receivable.DebtReceivableRequest;
import org.example.backend.dto.request.receivable.DebtReceivableUpdateRequest;
import org.example.backend.dto.response.receivable.DebtReceivableDetailResponse;
import org.example.backend.dto.response.receivable.DebtReceivableRepaymentResponse;
import org.example.backend.dto.response.receivable.DebtReceivableResponse;
import org.example.backend.dto.response.receivable.DebtReceivableSummaryResponse;
import org.example.backend.entity.Transaction;
import org.example.backend.entity.User.User;
import org.example.backend.entity.Wallet;
import org.example.backend.entity.receivable.DebtReceivable;
import org.example.backend.entity.receivable.DebtReceivableRepayment;
import org.example.backend.enums.ReceivableStatus;
import org.example.backend.enums.TransactionType;
import org.example.backend.enums.WalletType;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.receivable.DebtReceivableRepaymentRepository;
import org.example.backend.repository.receivable.DebtReceivableRepository;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@Slf4j
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class DebtReceivableService {

    DebtReceivableRepository debtReceivableRepository;
    DebtReceivableRepaymentRepository debtReceivableRepaymentRepository;
    WalletRepository walletRepository;
    TransactionRepository transactionRepository;
    AuthenticationService authenticationService;

    @Transactional
    public DebtReceivableResponse createReceivable(DebtReceivableRequest request) {
        User user = authenticationService.getUserByContext();
        String trimmedName = request.getName().trim();

        if (debtReceivableRepository.existsByUserIdAndNameIgnoreCaseAndIsActiveTrue(user.getId(), trimmedName)) {
            throw new AppException(ErrorCode.RECEIVABLE_NAME_EXISTED);
        }

        Wallet sourceWallet = walletRepository.findByIdAndUserIdAndIsActiveTrue(request.getSourceWalletId(), user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));
        if (sourceWallet.getType() == WalletType.CREDIT || sourceWallet.getType() == WalletType.SAVING) {
            throw new AppException(ErrorCode.RECEIVABLE_WALLET_INVALID);
        }

        BigDecimal principal = request.getPrincipalAmount();
        LocalDate lentDate = request.getLentDate() != null ? request.getLentDate() : LocalDate.now();
        if (request.getDueDate() != null && request.getDueDate().isBefore(lentDate)) {
            throw new AppException(ErrorCode.RECEIVABLE_INVALID_DATE_RANGE);
        }
        LocalDateTime transactionDate = lentDate.equals(LocalDate.now())
                ? LocalDateTime.now()
                : lentDate.atStartOfDay();

        // Cho vay = tiền ra khỏi ví (TRANSFER, không tính vào chi tiêu tháng)
        sourceWallet.debit(principal);
        walletRepository.save(sourceWallet);
        transactionRepository.save(Transaction.builder()
                .user(user)
                .wallet(sourceWallet)
                .amount(principal)
                .type(TransactionType.TRANSFER)
                .transactionDate(transactionDate)
                .note("Cho vay: " + trimmedName)
                .balanceAfter(sourceWallet.getBalance())
                .build());

        DebtReceivable receivable = DebtReceivable.builder()
                .user(user)
                .name(trimmedName)
                .borrowerName(request.getBorrowerName().trim())
                .principalAmount(principal)
                .remainingAmount(principal)
                .status(ReceivableStatus.ACTIVE)
                .lentDate(lentDate)
                .dueDate(request.getDueDate())
                .note(blankToNull(request.getNote()))
                .isActive(true)
                .build();
        DebtReceivable saved = debtReceivableRepository.save(receivable);

        log.info("User {} lent '{}' to {}", user.getUsername(), saved.getName(), saved.getBorrowerName());
        return toResponse(saved, LocalDate.now());
    }

    public DebtReceivableSummaryResponse getSummary() {
        User user = authenticationService.getUserByContext();
        List<DebtReceivable> receivables = debtReceivableRepository.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(user.getId());

        BigDecimal totalOutstanding = BigDecimal.ZERO;
        BigDecimal totalPrincipal = BigDecimal.ZERO;
        long activeCount = 0;
        long overdueCount = 0;
        LocalDate today = LocalDate.now();

        for (DebtReceivable r : receivables) {
            totalPrincipal = totalPrincipal.add(r.getPrincipalAmount());
            totalOutstanding = totalOutstanding.add(r.getRemainingAmount());
            if (r.getRemainingAmount().compareTo(BigDecimal.ZERO) > 0) {
                activeCount++;
                if (isOverdue(r, today)) {
                    overdueCount++;
                }
            }
        }
        return DebtReceivableSummaryResponse.builder()
                .totalOutstanding(totalOutstanding)
                .totalPrincipal(totalPrincipal)
                .activeCount(activeCount)
                .overdueCount(overdueCount)
                .build();
    }

    public List<DebtReceivableResponse> getMyReceivables(ReceivableStatus status, String search) {
        User user = authenticationService.getUserByContext();
        List<DebtReceivable> receivables = debtReceivableRepository.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(user.getId());

        LocalDate today = LocalDate.now();
        String keyword = search != null ? search.trim().toLowerCase() : "";
        return receivables.stream()
                .filter(r -> status == null || resolveActualStatus(r, today) == status)
                .filter(r -> keyword.isEmpty()
                        || r.getName().toLowerCase().contains(keyword)
                        || r.getBorrowerName().toLowerCase().contains(keyword))
                .map(r -> toResponse(r, today))
                .toList();
    }

    public DebtReceivableDetailResponse getReceivableDetail(String id) {
        User user = authenticationService.getUserByContext();
        DebtReceivable receivable = debtReceivableRepository.findByIdAndUserIdAndIsActiveTrue(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RECEIVABLE_NOT_FOUND));

        List<DebtReceivableRepaymentResponse> repayments =
                debtReceivableRepaymentRepository.findByDebtReceivableIdOrderByReceivedDateDesc(id)
                        .stream()
                        .map(r -> DebtReceivableRepaymentResponse.builder()
                                .id(r.getId())
                                .debtReceivableId(receivable.getId())
                                .amountReceived(r.getAmountReceived())
                                .walletId(r.getWalletId())
                                .walletName(r.getWalletName())
                                .receivedDate(r.getReceivedDate())
                                .note(r.getNote())
                                .createdAt(r.getCreatedAt())
                                .build())
                        .toList();

        return DebtReceivableDetailResponse.builder()
                .receivable(toResponse(receivable, LocalDate.now()))
                .repayments(repayments)
                .build();
    }

    @Transactional
    public DebtReceivableResponse updateReceivable(String id, DebtReceivableUpdateRequest request) {
        User user = authenticationService.getUserByContext();
        DebtReceivable receivable = debtReceivableRepository.findByIdAndUserIdAndIsActiveTrue(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RECEIVABLE_NOT_FOUND));

        if (request.getName() != null && !request.getName().isBlank()) {
            String newName = request.getName().trim();
            if (!newName.equalsIgnoreCase(receivable.getName())
                    && debtReceivableRepository.existsByUserIdAndNameIgnoreCaseAndIsActiveTrue(user.getId(), newName)) {
                throw new AppException(ErrorCode.RECEIVABLE_NAME_EXISTED);
            }
            receivable.setName(newName);
        }
        if (request.getBorrowerName() != null && !request.getBorrowerName().isBlank()) {
            receivable.setBorrowerName(request.getBorrowerName().trim());
        }
        if (request.getDueDate() != null) {
            receivable.setDueDate(request.getDueDate());
        }
        if (request.getNote() != null) {
            receivable.setNote(blankToNull(request.getNote()));
        }
        return toResponse(debtReceivableRepository.save(receivable), LocalDate.now());
    }

    @Transactional
    public DebtReceivableRepaymentResponse recordRepayment(String receivableId, DebtReceivableRepaymentRequest request) {
        User user = authenticationService.getUserByContext();

        DebtReceivable receivable = debtReceivableRepository.findByIdAndUserIdForUpdate(receivableId, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RECEIVABLE_NOT_FOUND));

        BigDecimal amount = request.getAmount();
        if (amount.compareTo(receivable.getRemainingAmount()) > 0) {
            throw new AppException(ErrorCode.RECEIVABLE_EXCEEDS_REMAINING);
        }

        Wallet wallet = walletRepository.findByIdAndUserIdAndIsActiveTrue(request.getWalletId(), user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));

        // Thu hồi = tiền vào ví (TRANSFER, không tính vào thu nhập tháng)
        wallet.requireNonCreditWallet();
        wallet.credit(amount);
        walletRepository.save(wallet);

        LocalDateTime receivedDate = request.getReceivedDate() != null ? request.getReceivedDate() : LocalDateTime.now();
        String customNote = blankToNull(request.getNote());

        transactionRepository.save(Transaction.builder()
                .user(user)
                .wallet(wallet)
                .amount(amount)
                .type(TransactionType.TRANSFER)
                .transactionDate(receivedDate)
                .note(customNote != null ? "[Thu hồi] " + customNote : "Thu hồi khoản cho vay: " + receivable.getName())
                .balanceAfter(wallet.getBalance())
                .build());

        BigDecimal newRemaining = receivable.getRemainingAmount().subtract(amount);
        receivable.setRemainingAmount(newRemaining);
        if (newRemaining.compareTo(BigDecimal.ZERO) == 0) {
            receivable.setStatus(ReceivableStatus.PAID);
        }

        DebtReceivableRepayment savedRepayment = debtReceivableRepaymentRepository.save(DebtReceivableRepayment.builder()
                .debtReceivable(receivable)
                .amountReceived(amount)
                .walletId(wallet.getId())
                .walletName(wallet.getName())
                .receivedDate(receivedDate)
                .note(customNote)
                .build());

        debtReceivableRepository.save(receivable);

        return DebtReceivableRepaymentResponse.builder()
                .id(savedRepayment.getId())
                .debtReceivableId(receivable.getId())
                .amountReceived(amount)
                .remainingAmountAfter(newRemaining)
                .walletId(wallet.getId())
                .walletName(wallet.getName())
                .receivedDate(receivedDate)
                .note(savedRepayment.getNote())
                .createdAt(savedRepayment.getCreatedAt())
                .build();
    }

    @Transactional
    public void deleteReceivable(String id) {
        User user = authenticationService.getUserByContext();
        DebtReceivable receivable = debtReceivableRepository.findByIdAndUserIdAndIsActiveTrue(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RECEIVABLE_NOT_FOUND));

        receivable.setIsActive(false);
        debtReceivableRepository.save(receivable);
    }

    private ReceivableStatus resolveActualStatus(DebtReceivable receivable, LocalDate today) {
        if (receivable.getRemainingAmount().compareTo(BigDecimal.ZERO) == 0) {
            return ReceivableStatus.PAID;
        }
        return isOverdue(receivable, today) ? ReceivableStatus.OVERDUE : ReceivableStatus.ACTIVE;
    }

    private boolean isOverdue(DebtReceivable receivable, LocalDate today) {
        return receivable.getDueDate() != null
                && today.isAfter(receivable.getDueDate())
                && receivable.getRemainingAmount().compareTo(BigDecimal.ZERO) > 0;
    }

    private DebtReceivableResponse toResponse(DebtReceivable receivable, LocalDate today) {
        boolean overdue = isOverdue(receivable, today);
        return DebtReceivableResponse.builder()
                .id(receivable.getId())
                .name(receivable.getName())
                .borrowerName(receivable.getBorrowerName())
                .principalAmount(receivable.getPrincipalAmount())
                .remainingAmount(receivable.getRemainingAmount())
                .status(resolveActualStatus(receivable, today))
                .lentDate(receivable.getLentDate())
                .dueDate(receivable.getDueDate())
                .note(receivable.getNote())
                .overdue(overdue)
                .createdAt(receivable.getCreatedAt())
                .build();
    }

    private String blankToNull(String value) {
        return (value != null && !value.isBlank()) ? value.trim() : null;
    }
}