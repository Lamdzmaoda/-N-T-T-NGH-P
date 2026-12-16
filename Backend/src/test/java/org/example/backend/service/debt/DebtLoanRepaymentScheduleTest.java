package org.example.backend.service.debt;

import org.example.backend.dto.request.debt.DebtRepaymentRequest;
import org.example.backend.entity.User.User;
import org.example.backend.entity.Wallet;
import org.example.backend.entity.debt.DebtLoan;
import org.example.backend.entity.debt.DebtRepayment;
import org.example.backend.enums.DebtLoanStatus;
import org.example.backend.enums.DebtLoanType;
import org.example.backend.enums.WalletType;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.categories.CategoryRepository;
import org.example.backend.repository.debt.DebtLoanRepository;
import org.example.backend.repository.debt.DebtRepaymentRepository;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Optional;

import static java.math.BigDecimal.ZERO;
import static java.math.BigDecimal.valueOf;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class DebtLoanRepaymentScheduleTest {
    private static final LocalDate JAN_31 = LocalDate.of(2026, 1, 31);
    private final DebtLoanRepository loans = mock(DebtLoanRepository.class);
    private final DebtRepaymentRepository repayments = mock(DebtRepaymentRepository.class);
    private final WalletRepository wallets = mock(WalletRepository.class);
    private final TransactionRepository transactions = mock(TransactionRepository.class);
    private final CategoryRepository categories = mock(CategoryRepository.class);
    private final AuthenticationService auth = mock(AuthenticationService.class);
    private final DebtLoanService service = new DebtLoanService(loans, repayments, wallets, transactions, categories, auth);
    private final DebtLoan loan = DebtLoan.builder().id("loan").name("Khoản vay")
            .type(DebtLoanType.TERM_LOAN).principalAmount(valueOf(12_000_000)).remainingAmount(valueOf(12_000_000))
            .nextPaymentDate(JAN_31).monthlyPayment(valueOf(3_000_000)).build();
    private final Wallet wallet = Wallet.builder().id("wallet").name("Ví")
            .type(WalletType.BANK).balance(valueOf(20_000_000)).build();

    @BeforeEach
    void setUp() {
        when(auth.getUserByContext()).thenReturn(User.builder().id("owner").build());
        when(loans.findByIdAndUserIdForUpdate("loan", "owner")).thenReturn(Optional.of(loan));
        when(wallets.findByIdAndUserIdAndIsActiveTrue("wallet", "owner")).thenReturn(Optional.of(wallet));
        when(repayments.save(any(DebtRepayment.class))).thenAnswer(call -> call.getArgument(0));
    }

    private void pay(long principal, long interest, LocalDate installment) {
        service.recordRepayment("loan", DebtRepaymentRequest.builder().paymentWalletId("wallet")
                .principalPaid(valueOf(principal)).interestPaid(valueOf(interest)).installmentDate(installment).build());
    }

    @Test
    void partialPaymentLeavesCurrentDateAndReducesInstallmentAmount() {
        pay(1_000_000, 200_000, JAN_31);

        assertEquals(JAN_31, loan.getNextPaymentDate());
        assertEquals(valueOf(1_200_000), loan.getInstallmentPaid());
        assertEquals(valueOf(1_800_000), DebtInstallmentSchedule.currentRemaining(loan));
        assertEquals(valueOf(18_800_000), wallet.getBalance());
    }

    @Test
    void accumulatedPaymentsCloseOnlyTheCurrentInstallment() {
        pay(1_000_000, 200_000, JAN_31);
        pay(1_700_000, 100_000, JAN_31);

        assertEquals(LocalDate.of(2026, 2, 28), loan.getNextPaymentDate());
        assertEquals(ZERO, loan.getInstallmentPaid());
        assertEquals(valueOf(3_000_000), DebtInstallmentSchedule.currentRemaining(loan));
    }

    @Test
    void dayThirtyOneReturnsAfterShortMonth() {
        pay(3_000_000, 0, JAN_31);
        assertEquals(LocalDate.of(2026, 2, 28), loan.getNextPaymentDate());

        pay(3_000_000, 0, loan.getNextPaymentDate());
        assertEquals(LocalDate.of(2026, 3, 31), loan.getNextPaymentDate());
        assertEquals(31, loan.getInstallmentDay());
    }

    @Test
    void fullPayoffClearsFutureInstallmentsEvenOutsideTheScheduledPayment() {
        pay(1_000_000, 200_000, JAN_31);
        pay(11_000_000, 0, null);

        assertEquals(DebtLoanStatus.PAID, loan.getStatus());
        assertEquals(ZERO, loan.getRemainingAmount());
        assertNull(loan.getNextPaymentDate());
        assertNull(loan.getInstallmentDay());
        assertEquals(ZERO, loan.getInstallmentPaid());
        assertTrue(DebtInstallmentSchedule.between(loan, JAN_31, JAN_31.plusMonths(6)).isEmpty());
    }

    @Test
    void extraPrincipalDoesNotCloseTheScheduledInstallment() {
        pay(4_000_000, 0, null);

        assertEquals(JAN_31, loan.getNextPaymentDate());
        assertEquals(valueOf(8_000_000), loan.getRemainingAmount());
        assertEquals(valueOf(3_000_000), DebtInstallmentSchedule.currentRemaining(loan));
    }

    @Test
    void staleFormCannotBookPaymentAgainstTheNextInstallment() {
        pay(3_000_000, 0, JAN_31);
        var error = assertThrows(AppException.class, () -> pay(300_000, 0, JAN_31));

        assertEquals(ErrorCode.DEBT_INSTALLMENT_CHANGED, error.getErrorCode());
        assertEquals(valueOf(17_000_000), wallet.getBalance());
        verify(repayments, times(1)).save(any());
    }
}
