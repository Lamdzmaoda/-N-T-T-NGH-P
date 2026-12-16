package org.example.backend.service.group;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.entity.group.ExpenseGroup;
import org.example.backend.entity.group.ExpenseGroupMember.Status;
import org.example.backend.enums.ExpenseGroupType;
import org.example.backend.enums.FamilyCategory;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.group.ExpenseGroupMemberRepository;
import org.example.backend.repository.group.ExpenseGroupRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.YearMonth;
import java.time.format.DateTimeParseException;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(propagation = Propagation.MANDATORY)
public class FamilyGroupAccessService {
    AuthenticationService authenticationService;
    ExpenseGroupRepository groupRepository;
    ExpenseGroupMemberRepository memberRepository;

    public String currentUserId() {
        return authenticationService.getUserByContext().getId();
    }

    public ExpenseGroup requireFamily(String groupId, String userId, boolean forUpdate) {
        ExpenseGroup group = (forUpdate
                ? groupRepository.findByIdForUpdate(groupId)
                : groupRepository.findByIdAndIsDeletedFalse(groupId))
                .orElseThrow(() -> new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND));

        if (!memberRepository.existsByExpenseGroup_IdAndUser_IdAndStatus(
                groupId, userId, Status.ACTIVE)) {
            throw new AppException(ErrorCode.EXPENSE_GROUP_NOT_FOUND);
        }
        if (group.getGroupType() != ExpenseGroupType.FAMILY_FINANCE) {
            throw new AppException(ErrorCode.FAMILY_GROUP_REQUIRED);
        }
        return group;
    }

    public ExpenseGroup lockForOwner(String groupId, String userId) {
        ExpenseGroup group = requireFamily(groupId, userId, true);
        if (!group.getOwner().getId().equals(userId)) {
            throw new AppException(ErrorCode.FAMILY_OWNER_REQUIRED);
        }
        return group;
    }

    public YearMonth parseMonth(String input) {
        if (input == null || !input.matches("[0-9]{4}-[0-9]{2}")) {
            throw new AppException(ErrorCode.FAMILY_MONTH_INVALID);
        }
        try {
            YearMonth month = YearMonth.parse(input);
            if (month.getYear() < 1000 || month.getYear() > 9998) {
                throw new AppException(ErrorCode.FAMILY_MONTH_INVALID);
            }
            return month;
        } catch (DateTimeParseException ex) {
            throw new AppException(ErrorCode.FAMILY_MONTH_INVALID);
        }
    }

    public FamilyCategory parseCategory(String value) {
        if (value == null) throw new AppException(ErrorCode.FAMILY_CATEGORY_INVALID);
        try {
            return FamilyCategory.valueOf(value.strip());
        } catch (IllegalArgumentException ex) {
            throw new AppException(ErrorCode.FAMILY_CATEGORY_INVALID);
        }
    }
}
