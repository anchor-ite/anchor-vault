use anchor_lang::prelude::*;

mod error;
mod handlers;
mod state;
use handlers::*;

declare_id!("3mBHbF5sn4jdWhNEGfhyP5LVjbV9fNueCbU1NntKMUdS");

#[program]
pub mod anchor_vault {
    use super::*;
    //unlike account, instruction's discriminator can be 0, 
    //but to avoid any vulnerability I prefer to avoid 0 here too.
    //Discriminators do not need to be sequential, but for the sake
    //of readability it is better to have them as a sequence
    #[instruction(discriminator = 1)]
    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
       initialize::handler(ctx) 
    }

    #[instruction(discriminator = 2)]
    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        deposit::handler(ctx, amount)
    }

    #[instruction(discriminator = 3)]
    pub fn withdraw(ctx: Context<Withdraw>, amount: u64) -> Result<()> {
         withdraw::handler(ctx, amount)
    }

    #[instruction(discriminator = 4)]
    pub fn close(ctx: Context<Close>) -> Result<()> {
        close::handler(ctx)
    }
}

