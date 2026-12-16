package org.example.backend.repository.auth;

import org.example.backend.entity.RBAC.Permission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PermissionRepository extends JpaRepository<Permission, String> {

    List<Permission> findAllByOrderByNameAsc();
}
