package org.example.backend.entity.group;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.entity.User.User;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;


@Table(name = "group_members", uniqueConstraints = {
        @UniqueConstraint(name = "uk_group_member_group_user", columnNames = {"group_id", "user_id"})
}, indexes = {
        @Index(name = "idx_group_member_user_status", columnList = "user_id, status"),
        @Index(name = "idx_group_member_group_status", columnList = "group_id, status")
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE) // Lombok: Mặc định mọi trường là 'private'
@Entity
public class ExpenseGroupMember {

    public enum Status {
        PENDING, ACTIVE, INVITED, REJECTED, LEFT
    }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    private ExpenseGroup expenseGroup;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status;

    @Column(name = "bank_name", length = 32)
    String bankName;

    @Column(name = "bank_account", length = 32)
    String bankAccount;

    @Column(name = "bank_account_name", length = 100)
    String bankAccountName;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

}