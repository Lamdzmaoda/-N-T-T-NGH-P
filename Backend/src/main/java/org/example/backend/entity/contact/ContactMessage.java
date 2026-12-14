package org.example.backend.entity.contact;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.ContactStatus;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
@Table(name = "contact_message", indexes = {
        @Index(name = "idx_contact_status", columnList = "status"),
        @Index(name = "idx_contact_created_at", columnList = "create_at"),
        @Index(name = "idx_contact_is_deleted", columnList = "isDeleted")
})
public class ContactMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @Column(nullable = false, length = 120)
    String name;

    @Column(nullable = false, length = 150)
    String email;

    @Column(length = 200)
    String subject;

    Integer rating;

    @Column(nullable = false, columnDefinition = "TEXT")
    String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    ContactStatus status;

    @Column(columnDefinition = "TEXT")
    String adminNote;

    String handledBy;

    @Column(length = 64)
    String ipAddress;

    @Column(length = 512)
    String userAgent;

    @Builder.Default
    @Column(nullable = false)
    Boolean isDeleted = false;

    @CreationTimestamp
    LocalDateTime create_at;

    @UpdateTimestamp
    LocalDateTime update_at;
}
