package org.example.backend.repository.group;

public interface FamilyMemberAmount extends GroupMemberAmount {
    String getDisplayName();
    boolean getArchived();
}
