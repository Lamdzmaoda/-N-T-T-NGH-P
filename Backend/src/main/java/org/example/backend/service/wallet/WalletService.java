package org.example.backend.service.wallet;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.dto.request.wallet.WalletCreationRequest;
import org.example.backend.dto.request.wallet.WalletUpdateRequest;
import org.example.backend.dto.response.wallet.TotalBalanceResponse;
import org.example.backend.dto.response.wallet.WalletResponse;
import org.example.backend.entity.User.User;
import org.example.backend.entity.Wallet;
import org.example.backend.enums.WalletType;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.mapper.wallet.WalletMapper;
import org.example.backend.repository.auth.UserRepository;
import org.example.backend.repository.debt.DebtLoanRepository;
import org.example.backend.repository.saving.SavingGoalRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class WalletService {
    WalletRepository walletRepository;
    WalletMapper walletMapper;
    AuthenticationService authenticationService;
    DebtLoanRepository debtLoanRepository;
    SavingGoalRepository savingGoalRepository;


    @Transactional
    public WalletResponse createWallet(WalletCreationRequest request){
        User user = authenticationService.getUserByContext();
        if(walletRepository.existsByUserIdAndNameIgnoreCaseAndIsActiveTrue(user.getId(), request.getName())){
            throw new AppException(ErrorCode.WALLET_NAME_EXISTED);
        }
        BigDecimal balance = request.getInitialBalance() != null ? request.getInitialBalance() : BigDecimal.ZERO;

        boolean includeInTotal = request.getIncludeInTotal() != null ? request.getIncludeInTotal() : true;

        Wallet wallet = Wallet.builder()
                .user(user)
                .name(request.getName().trim())
                .type(request.getType())
                .balance(balance)
                .currency("VND")
                .includeInTotal(includeInTotal)
                .isActive(true)
                .build();

        return walletMapper.toWalletResponse(walletRepository.save(wallet));
     }
    public List<WalletResponse> getMyWallets() {
        User user = authenticationService.getUserByContext();
        return walletRepository.findByUserIdAndIsActiveTrue(user.getId())
                .stream().map(walletMapper::toWalletResponse).toList();
    }
    public List<WalletResponse> getMyWalletsOfType(WalletType type) {
        User user = authenticationService.getUserByContext();
        List<Wallet> wallets = walletRepository.findByUserIdAndTypeAndIsActiveTrue(user.getId(), type);
        return walletMapper.toWalletResponseList(wallets);
    }

    public WalletResponse getWalletById(String id) {
        User user = authenticationService.getUserByContext();
        Wallet wallet = walletRepository.findByIdAndUserIdAndIsActiveTrue(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));
        return walletMapper.toWalletResponse(wallet);
    }
    @Transactional
    public WalletResponse updateWallet(String id, WalletUpdateRequest request){
        User user = authenticationService.getUserByContext();

        Wallet wallet = walletRepository.findByIdAndUserIdAndIsActiveTrue(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));

        if(!wallet.getName().equalsIgnoreCase(request.getName()) && walletRepository.existsByUserIdAndNameIgnoreCaseAndIsActiveTrue(user.getId(), request.getName())){
            throw new AppException(ErrorCode.WALLET_NAME_EXISTED);
        }
        
        wallet.setName(request.getName().trim());
        if (wallet.getType() == WalletType.CREDIT
        && debtLoanRepository.existsByWalletIdAndIsActiveTrue(id)
        && (request.getType() != WalletType.CREDIT
                || Boolean.TRUE.equals(request.getIncludeInTotal()))) {
    throw new AppException(ErrorCode.CREDIT_WALLET_MANAGED_BY_DEBT_LEDGER);
}
        wallet.setType(request.getType());
        if (wallet.getType() == WalletType.CREDIT
        && debtLoanRepository.existsByWalletIdAndIsActiveTrue(id)) {
    throw new AppException(ErrorCode.CREDIT_WALLET_MANAGED_BY_DEBT_LEDGER);
}
        if(request.getIncludeInTotal() != null){
            wallet.setIncludeInTotal(request.getIncludeInTotal());
        }

        return  walletMapper.toWalletResponse(walletRepository.save(wallet));
    }
    @Transactional
    public void transferState(String id){
        User user = authenticationService.getUserByContext();
          
        Wallet wallet = walletRepository.findByIdAndUserIdAndIsActiveTrue(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));
        if(wallet.getIncludeInTotal() != null && wallet.getIncludeInTotal()){
            wallet.setIncludeInTotal(false);
        }else {
            wallet.setIncludeInTotal(true);
        }

    }

    @Transactional
    public void deleteWallet(String id) {
        User user = authenticationService.getUserByContext();
        Wallet wallet = walletRepository.findByIdAndUserIdAndIsActiveTrue(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));
        if (wallet.getType() == WalletType.CREDIT && debtLoanRepository.existsByWalletIdAndIsActiveTrue(wallet.getId())) {
            throw new AppException(ErrorCode.WALLET_LINKED_TO_LOAN);
        }
        if (wallet.getType() == WalletType.SAVING && savingGoalRepository.existsByWalletIdAndIsDeletedFalse(wallet.getId())) {
            throw new AppException(ErrorCode.WALLET_LINKED_TO_SAVING);
        }
        wallet.setIsActive(false);
        walletRepository.save(wallet);
    }

    public TotalBalanceResponse getTotalBalance(){
        User user = authenticationService.getUserByContext();
        List<Wallet> wallets = walletRepository.findByUserIdAndIsActiveTrue(user.getId());

        BigDecimal total = wallets.stream().filter(wallet -> wallet.getIncludeInTotal() == true).map(Wallet::getBalance).reduce(BigDecimal.ZERO, BigDecimal::add);
        return TotalBalanceResponse.builder()
                .totalBalance(total)
                .currency("VND")
                .totalWallets(wallets.size())
                .build();
    }
    @Transactional(readOnly = true)
    public List<WalletResponse> getTrashWallets() {
        User user = authenticationService.getUserByContext();
        return walletRepository.findByUserIdAndIsActiveFalse(user.getId())
                .stream()
                .map(walletMapper::toWalletResponse)
                .toList();
    }

    @Transactional
    public void restoreWallet(String id){
        User user = authenticationService.getUserByContext();
        Wallet wallet = walletRepository.findById(id)
                .filter(w -> w.getUser().getId().equals(user.getId()) && Boolean.FALSE.equals(w.getIsActive()))
                .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));

        wallet.setIsActive(true);
        walletRepository.save(wallet);
    }
    @Transactional
    public void permanentDeleteWallet(String id) {
        User user = authenticationService.getUserByContext();
        Wallet wallet = walletRepository.findById(id)
                .filter(w -> w.getUser().getId().equals(user.getId()) && Boolean.FALSE.equals(w.getIsActive()))
                .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));
        walletRepository.delete(wallet);
    }

}
