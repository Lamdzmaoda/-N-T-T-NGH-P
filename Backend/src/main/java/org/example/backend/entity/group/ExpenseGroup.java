package org.example.backend.entity.group;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.entity.User.User;
import org.example.backend.enums.ExpenseGroupType;


import java.time.Instant;

@Table(name = "expense_groups")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE) // Lombok: Mặc định mọi trường là 'private'
@Entity
public class ExpenseGroup {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @Column(nullable = false, length = 120)
    String name;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "group_type", nullable = false, length = 24, updatable = false)
    ExpenseGroupType groupType = ExpenseGroupType.BILL_SPLIT;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    User owner;

    @Column(name = "invite_token_hash", unique = true, length = 64)
    String inviteTokenHash;

    @Column(name = "invite_expires_at")
    Instant inviteExpiresAt;

    @Column(name = "is_deleted", nullable = false)
    boolean isDeleted;
}