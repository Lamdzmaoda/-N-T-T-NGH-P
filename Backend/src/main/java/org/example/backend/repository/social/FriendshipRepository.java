package org.example.backend.repository.social;

import org.example.backend.entity.social.Friendship;
import org.example.backend.enums.FriendshipStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FriendshipRepository extends JpaRepository<Friendship, String> {

    @EntityGraph(attributePaths = {"requester", "addressee"})
    @Query("""
            SELECT f FROM Friendship f
            WHERE (f.requester.id = :u1 AND f.addressee.id = :u2)
               OR (f.requester.id = :u2 AND f.addressee.id = :u1)
            """)
    Optional<Friendship> findBetweenUsers(@Param("u1") String user1, @Param("u2") String user2);

    @Query("""
            SELECT COUNT(f) > 0 FROM Friendship f
            WHERE f.status = org.example.backend.enums.FriendshipStatus.ACCEPTED
              AND ((f.requester.id = :u1 AND f.addressee.id = :u2)
                OR (f.requester.id = :u2 AND f.addressee.id = :u1))
            """)
    boolean existsAcceptedBetween(@Param("u1") String user1, @Param("u2") String user2);

    @EntityGraph(attributePaths = {"requester", "addressee"})
    @Query("""
            SELECT f FROM Friendship f
            WHERE f.status = org.example.backend.enums.FriendshipStatus.ACCEPTED
              AND (f.requester.id = :userId OR f.addressee.id = :userId)
            ORDER BY f.updatedAt DESC
            """)
    List<Friendship> findAcceptedFriendships(@Param("userId") String userId);

    @EntityGraph(attributePaths = {"requester"})
    List<Friendship> findByAddressee_IdAndStatusOrderByCreatedAtDesc(String addresseeId, FriendshipStatus status);

    @EntityGraph(attributePaths = {"addressee"})
    List<Friendship> findByRequester_IdAndStatusOrderByCreatedAtDesc(String requesterId, FriendshipStatus status);

    @EntityGraph(attributePaths = {"requester", "addressee"})
    @Query("""
            SELECT f FROM Friendship f
            WHERE (f.requester.id = :userId AND f.addressee.id IN :otherIds)
               OR (f.addressee.id = :userId AND f.requester.id IN :otherIds)
            """)
    List<Friendship> findAllBetweenUserAndOthers(
            @Param("userId") String userId,
            @Param("otherIds") List<String> otherIds);
}