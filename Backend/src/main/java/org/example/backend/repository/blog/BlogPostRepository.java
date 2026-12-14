package org.example.backend.repository.blog;

import jakarta.persistence.LockModeType;
import org.example.backend.entity.blog.BlogPost;
import org.example.backend.enums.BlogPostStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface BlogPostRepository extends JpaRepository<BlogPost, String> {

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, String id);

    Optional<BlogPost> findByIdAndIsDeletedFalse(String id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM BlogPost b WHERE b.id = :id AND b.isDeleted = false")
    Optional<BlogPost> lockActiveById(@Param("id") String id);

    Optional<BlogPost> findByIdAndStatusAndIsDeletedFalse(String id, BlogPostStatus status);

    Optional<BlogPost> findBySlugAndStatusAndIsDeletedFalse(String slug, BlogPostStatus status);

    @Query("""
        SELECT b FROM BlogPost b
        WHERE b.isDeleted = false
          AND (:status IS NULL OR b.status = :status)
          AND (:keyword IS NULL OR :keyword = ''
                OR LOWER(b.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(b.summary) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(b.tags) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(b.slug) LIKE LOWER(CONCAT('%', :keyword, '%')))
        """)
    Page<BlogPost> searchForAdmin(@Param("keyword") String keyword,
                                  @Param("status") BlogPostStatus status,
                                  Pageable pageable);

    @Query("""
        SELECT b FROM BlogPost b
        WHERE b.isDeleted = false
          AND b.status = org.example.backend.enums.BlogPostStatus.PUBLISHED
          AND (:keyword IS NULL OR :keyword = ''
                OR LOWER(b.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(b.summary) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(b.tags) LIKE LOWER(CONCAT('%', :keyword, '%')))
        """)
    Page<BlogPost> searchPublished(@Param("keyword") String keyword, Pageable pageable);
}
