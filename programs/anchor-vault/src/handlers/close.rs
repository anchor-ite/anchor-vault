use anchor_lang::prelude::*;
use anchor_lang::system_program::{transfer, Transfer};
use crate::state::VaultState;
use crate::error::VaultError;

#[derive(Accounts)]

pub struct Close<'info> {
    #[account(mut)]
    user: Signer<'info>,
    #[account(
        mut,
        close = user,
        seeds = [b"state", user.key().as_ref()],
        bump = vault_state.state_bump,
    )]
    vault_state: Account<'info, VaultState>,

    #[account(
        mut,
        seeds = [b"vault", vault_state.key().as_ref()],
        bump,
    )]
    vault: SystemAccount<'info>,

    system_program: Program<'info, System>,
}

impl<'info> Close<'info> {
    pub fn close(&mut self) -> Result<()> {
        let cpi_program = self.system_program.key();

        let cpi_accounts = Transfer{
            from: self.vault.to_account_info(), 
            to: self.user.to_account_info(), 
        };

        let signer_seeds: &[&[&[u8]]] = &[&[
            b"vault",
            self.vault_state.to_account_info().key.as_ref(),
            &[self.vault_state.vault_bump]
        ]];

        let cpi_ctx = CpiContext::new_with_signer(
            cpi_program,
            cpi_accounts,
            signer_seeds,
        );

        require!(self.vault.lamports() != 0, VaultError::VaultIsClosed);
        transfer(cpi_ctx, self.vault.lamports())
    }
}

pub fn handler(ctx: Context<Close>) -> Result<()> {
    ctx.accounts.close()
}
