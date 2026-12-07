package org.example.backend.repository.receivable;

import org.example.backend.entity.receivable.DebtReceivableRepayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DebtReceivableRepaymentRepository extends JpaRepository<DebtReceivableRepayment, String> {
    List<DebtReceivableRepayment> findByDebtReceivableIdOrderByReceivedDateDesc(String debtReceivableId);
}