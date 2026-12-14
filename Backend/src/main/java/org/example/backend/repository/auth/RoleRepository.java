package org.example.backend.repository.auth;

import org.example.backend.entity.RBAC.Permission;
import org.example.backend.entity.RBAC.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Set;

@Repository
public interface RoleRepository extends JpaRepository<Role, String> {

    List<Role> findAllByOrderByNameAsc();

    @Query("SELECT COUNT(r) FROM Role r JOIN r.permissions p WHERE p.name = :permissionName")
    long countRolesUsingPermission(@Param("permissionName") String permissionName);

    @Query("SELECT p FROM Role r JOIN r.permissions p WHERE r.name = :roleName")
    Set<Permission> findPermissionsByRoleName(@Param("roleName") String roleName);
}
