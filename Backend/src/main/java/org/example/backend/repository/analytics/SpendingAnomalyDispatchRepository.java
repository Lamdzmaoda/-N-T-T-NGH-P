package org.example.backend.repository.analytics;

import jakarta.persistence.LockModeType;
import org.example.backend.entity.User.User;
import org.example.backend.entity.analytics.SpendingAnomalyDispatch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SpendingAnomalyDispatchRepository extends JpaRepository<SpendingAnomalyDispatch, String> {

}