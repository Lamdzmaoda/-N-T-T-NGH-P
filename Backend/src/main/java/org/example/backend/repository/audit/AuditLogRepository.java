package org.example.backend.repository.audit;

import org.example.backend.entity.audit.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, String> {

    @Query("""
        SELECT MIN(a.create_at) FROM AuditLog a
        WHERE a.targetType = 'BLOG_POST'
          AND a.targetId = :postId
          AND (a.action = 'CONTENT_PUBLISH' OR
               (a.action IN ('CONTENT_CREATE', 'CONTENT_UPDATE') AND a.detail LIKE '%(PUBLISHED)'))
        """)
    LocalDateTime findFirstBlogPublication(@Param("postId") String postId);

    @Query("""
        SELECT a FROM AuditLog a
        WHERE (:keyword IS NULL OR :keyword = ''
                OR LOWER(a.actorUsername) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(a.actorEmail) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(a.targetLabel) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(a.detail) LIKE LOWER(CONCAT('%', :keyword, '%')))
          AND (:action IS NULL OR :action = '' OR a.action = :action)
          AND (:targetType IS NULL OR :targetType = '' OR a.targetType = :targetType)
          AND (:startDate IS NULL OR a.create_at >= :startDate)
          AND (:endDate IS NULL OR a.create_at <= :endDate)
        """)
    Page<AuditLog> search(
            @Param("keyword") String keyword,
            @Param("action") String action,
            @Param("targetType") String targetType,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            Pageable pageable);

    @Query("SELECT DISTINCT a.action FROM AuditLog a ORDER BY a.action")
    List<String> findDistinctActions();

    @Query("SELECT DISTINCT a.targetType FROM AuditLog a WHERE a.targetType IS NOT NULL ORDER BY a.targetType")
    List<String> findDistinctTargetTypes();
}
