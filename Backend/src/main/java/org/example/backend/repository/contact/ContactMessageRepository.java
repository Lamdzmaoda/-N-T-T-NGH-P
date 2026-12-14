package org.example.backend.repository.contact;

import org.example.backend.entity.contact.ContactMessage;
import org.example.backend.enums.ContactStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ContactMessageRepository extends JpaRepository<ContactMessage, String> {

    Optional<ContactMessage> findByIdAndIsDeletedFalse(String id);

    @Query("""
        SELECT c FROM ContactMessage c
        WHERE c.isDeleted = false
          AND (:status IS NULL OR c.status = :status)
          AND (:keyword IS NULL OR :keyword = ''
                OR LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(c.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(c.subject) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(c.message) LIKE LOWER(CONCAT('%', :keyword, '%')))
        """)
    Page<ContactMessage> search(@Param("keyword") String keyword,
                                @Param("status") ContactStatus status,
                                Pageable pageable);
}
