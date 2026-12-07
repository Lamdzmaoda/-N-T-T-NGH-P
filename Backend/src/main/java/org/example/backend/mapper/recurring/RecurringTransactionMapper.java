package org.example.backend.mapper.recurring;

import org.example.backend.dto.response.recurring.RecurringTransactionResponse;
import org.example.backend.entity.recurring.RecurringTransaction;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface RecurringTransactionMapper {
    @Mapping(source = "wallet.id", target = "walletId")
    @Mapping(source = "wallet.name", target = "walletName")
    @Mapping(source = "category.id", target = "categoryId")
    @Mapping(source = "category.name", target = "categoryName")
    @Mapping(source = "category.color", target = "categoryColor")
    @Mapping(source = "category.icon", target = "categoryIcon")
    @Mapping(source = "destinationWallet.id", target = "destinationWalletId")
    @Mapping(source = "destinationWallet.name", target = "destinationWalletName")
    RecurringTransactionResponse toResponse(RecurringTransaction recurringTransaction);
}
