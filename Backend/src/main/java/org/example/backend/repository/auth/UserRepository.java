package org.example.backend.repository.auth;

import jakarta.persistence.LockModeType;
import org.example.backend.entity.User.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User,String> {
    boolean existsByUsername(String username);
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    @Query("""
        SELECT DISTINCT u FROM User u
        LEFT JOIN u.roles r
        WHERE (:keyword IS NULL OR :keyword = ''
                OR LOWER(u.email) like lower(concat('%', :keyword, '%'))
                OR lower(u.full_name) like lower(concat('%', :keyword, '%'))
                OR lower(u.username) like lower(concat('%', :keyword, '%'))
                OR lower(u.phone) like lower(concat('%', :keyword, '%')))
        and (:role IS NULL OR :role = '' OR r.name = :role)
        and (:startDate IS NULL OR u.create_at >= :startDate)
        and (:endDate is null or u.create_at <= :endDate)""")
    Page<User> findUsersWithFilters(
            @Param("keyword") String keyword,
            @Param("role") String role,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            Pageable pageable
            );

    @Query("""
        SELECT u FROM User u
        WHERE (u.isActive IS NULL OR u.isActive = true)
          AND u.id <> :currentUserId
          AND (
            LOWER(u.username) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(u.full_name) LIKE LOWER(CONCAT('%', :keyword, '%'))
          )
        """)
    Page<User> searchActiveUsersForFriend(
            @Param("keyword") String keyword,
            @Param("currentUserId") String currentUserId,
            Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT u FROM User u
            WHERE u.id = :userId
              AND (u.isActive IS NULL OR u.isActive = true)
            """)
    Optional<User> lockActiveUserForNotification(@Param("userId") String userId);

    @EntityGraph(attributePaths = {"profile", "roles"})
    Optional<User> findWithProfileAndRolesByUsername(String username);

    @Query("SELECT COUNT(u) FROM User u WHERE (u.isActive IS NULL OR u.isActive = true)")
    long countActiveUsers();

    @Query("""
            SELECT u FROM User u
            WHERE (u.isActive IS NULL OR u.isActive = true)
            ORDER BY u.id
            """)
    Slice<User> findActiveNotificationRecipients(Pageable pageable);

    @Query("SELECT COUNT(u) FROM User u WHERE u.isActive = false")
    long countLockedUsers();

    @Query("SELECT COUNT(u) FROM User u WHERE (u.isEmailVerified IS NULL OR u.isEmailVerified = false)")
    long countUnverifiedUsers();

    @Query("SELECT COUNT(u) FROM User u WHERE u.create_at >= :start AND u.create_at < :end")
    long countUsersCreatedBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    interface MonthlyRegistration {
        Integer getYearValue();
        Integer getMonthValue();
        Long getTotal();
    }

    @Query("""
        SELECT YEAR(u.create_at) AS yearValue, MONTH(u.create_at) AS monthValue, COUNT(u.id) AS total
        FROM User u
        WHERE u.create_at >= :start
        GROUP BY YEAR(u.create_at), MONTH(u.create_at)
        ORDER BY YEAR(u.create_at), MONTH(u.create_at)
        """)
    List<MonthlyRegistration> countRegistrationsByMonth(@Param("start") LocalDateTime start);

    @Query("""
        SELECT DISTINCT u FROM User u
        LEFT JOIN u.roles r
        WHERE (:keyword IS NULL OR :keyword = ''
                OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(u.full_name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(u.username) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(u.phone) LIKE LOWER(CONCAT('%', :keyword, '%')))
          AND (:role IS NULL OR :role = '' OR r.name = :role)
          AND (:status IS NULL OR u.isActive = :status)
          AND (:emailVerified IS NULL OR u.isEmailVerified = :emailVerified)
          AND (:startDate IS NULL OR u.create_at >= :startDate)
          AND (:endDate IS NULL OR u.create_at <= :endDate)
        """)
    Page<User> findUsersForAdmin(
            @Param("keyword") String keyword,
            @Param("role") String role,
            @Param("status") Boolean status,
            @Param("emailVerified") Boolean emailVerified,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            Pageable pageable);

    @Query("""
        SELECT COUNT(DISTINCT u) FROM User u JOIN u.roles r
        WHERE r.name = :roleName
          AND u.id <> :excludedUserId
          AND (u.isActive IS NULL OR u.isActive = true)
        """)
    long countActiveUsersByRoleNameExcluding(@Param("roleName") String roleName,
                                             @Param("excludedUserId") String excludedUserId);

    @Query("SELECT COUNT(DISTINCT u) FROM User u JOIN u.roles r WHERE r.name = :roleName")
    long countUsersByRoleName(@Param("roleName") String roleName);
}
