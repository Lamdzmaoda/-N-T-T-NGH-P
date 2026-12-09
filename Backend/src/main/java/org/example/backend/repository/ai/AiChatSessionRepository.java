package org.example.backend.repository.ai;

import org.example.backend.entity.ai.AiChatSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AiChatSessionRepository extends JpaRepository<AiChatSession, String> {
    List<AiChatSession> findAllByUserIdAndIsDeletedFalseOrderByLastMessageAtDescCreatedAtDesc(String userId);

    Optional<AiChatSession> findByIdAndIsDeletedFalse(String id);

    Optional<AiChatSession> findFirstByUserIdAndIsDeletedFalseOrderByLastMessageAtDescCreatedAtDesc(String userId);
}
