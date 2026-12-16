package org.example.backend.repository.group;

import org.example.backend.entity.group.GroupMessage;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GroupMessageRepository extends JpaRepository<GroupMessage, String> {

    @EntityGraph(attributePaths = {"sender", "sender.user"})
    Page<GroupMessage> findByGroup_IdOrderByCreatedAtDesc(String groupId, Pageable pageable);
}