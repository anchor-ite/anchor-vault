use anchor_lang::error_code;

#[error_code]
pub enum VaultError {
    #[msg("Deposit amount exceeds user balance")]
    InsufficientSolBalance,
    #[msg("Withdrawal amount exceeds vault balance.")]
    InsufficientVaultBalance,
    #[msg("Vault is already closed.")]
    VaultIsClosed,
}
