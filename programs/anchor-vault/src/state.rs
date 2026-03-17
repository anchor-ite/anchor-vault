use anchor_lang::prelude::*;

#[derive(InitSpace)]
//Anchor explicitly disallows #[account(discriminator = o)]

#[account(discriminator = 1)]

pub struct VaultState {
    pub vault_bump: u8,
    pub state_bump: u8,
}
