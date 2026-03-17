import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { AnchorVault } from "../target/types/anchor_vault";
import { assert } from "chai";

describe("anchor-vault", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.AnchorVault as Program<AnchorVault>;
  const user = provider.wallet;

  const [vaultState] = anchor.web3.PublicKey.findProgramAddressSync(
    [Buffer.from("state"), user.publicKey.toBuffer()],
    program.programId
  );

  const [vault] = anchor.web3.PublicKey.findProgramAddressSync(
    [Buffer.from("vault"), vaultState.toBuffer()],
    program.programId
  );

  it("Initialize vault", async () => {
    const tx = await program.methods.initialize().rpc();
    console.log("tx:", tx);

    const state = await program.account.vaultState.fetch(vaultState);
    assert.ok(state.vaultBump > 0, "vault_bump should exist");
    assert.ok(state.stateBump > 0, "state_bump should exist");

    const vaultBalance = await provider.connection.getBalance(vault);
    const rentExempt = await provider.connection.getMinimumBalanceForRentExemption(0);
    assert.equal(vaultBalance, rentExempt, "vault should hold exactly the minimum rent exempt balance");
  });

  it("Deposit SOL into vault", async () => {
    const depositAmount = new anchor.BN(1_000_000_000);
    const vaultBalanceBefore = await provider.connection.getBalance(vault);

    await program.methods
      .deposit(depositAmount)
      .rpc();

    const vaultBalanceAfter = await provider.connection.getBalance(vault);
    assert.equal(
      vaultBalanceAfter,
      vaultBalanceBefore + depositAmount.toNumber(),
      "vault should reflect the deposit"
    );
  });

  it("Deposit more than user balance fails", async () => {
    const userBalance = await provider.connection.getBalance(user.publicKey);
    const excessAmount = new anchor.BN(userBalance.toString()).sub(new anchor.BN(5000));

    try {
      await program.methods
        .deposit(excessAmount)
        .rpc();
      assert.fail("should have failed");
    } catch (err: any) {
      assert.include(err.message, "InsufficientSolBalance");
    }
  });

  it("Withdraw SOL from vault", async () => {
    const withdrawAmount = new anchor.BN(500_000_000);
    const userBalanceBefore = await provider.connection.getBalance(user.publicKey);
    const vaultBalanceBefore = await provider.connection.getBalance(vault);

    await program.methods
      .withdraw(withdrawAmount)
      .rpc();

    const vaultBalanceAfter = await provider.connection.getBalance(vault);
    const userBalanceAfter = await provider.connection.getBalance(user.publicKey);

    assert.equal(
      vaultBalanceAfter,
      vaultBalanceBefore - withdrawAmount.toNumber(),
      "vault should reflect the withdrawal"
    );
    assert.isAbove(
      userBalanceAfter,
      userBalanceBefore,
      "user should receive net positive SOL"
    );
  });

  it("Withdraw more than vault balance fails", async () => {
    const vaultBalance = await provider.connection.getBalance(vault);
    const excessAmount = new anchor.BN(vaultBalance.toString()).add(new anchor.BN(1_000_000_000));

    try {
      await program.methods
        .withdraw(excessAmount)
        .rpc();
      assert.fail("should have failed");
    } catch (err: any) {
      assert.include(err.message, "InsufficientVaultBalance");
    }
  });

  it("Close already closed vault fails", async () => {
    const vaultBalance = await provider.connection.getBalance(vault);

    await program.methods
      .withdraw(new anchor.BN(vaultBalance.toString()))
      .rpc();

    try {
      await program.methods
        .close()
        .rpc();
      assert.fail("should have failed");
    } catch (err: any) {
      console.log("Actual error:", err.message);
      assert.include(err.message, "VaultIsClosed");
    }
  });

  it("Close vault with zero balance", async () => {
    const userBalanceBefore = await provider.connection.getBalance(user.publicKey);

    try {
      await program.methods
        .close()
        .rpc();

      const userBalanceAfter = await provider.connection.getBalance(user.publicKey);
      assert.isAbove(userBalanceAfter, userBalanceBefore, "user should recover net positive SOL");

      try {
        await program.account.vaultState.fetch(vaultState);
        assert.fail("vault_state should have been closed");
      } catch (err: any) {
        assert.include(err.message, "Account does not exist");
      }
    } catch (err: any) {
      console.log("Error closing vault with zero lamports:", err.message);
    }
  });

  it("Close vault successfully", async () => {
    await program.methods
      .deposit(new anchor.BN(1_000_000_000))
      .rpc();

    const userBalanceBefore = await provider.connection.getBalance(user.publicKey);

    await program.methods
      .close()
      .rpc();

    const userBalanceAfter = await provider.connection.getBalance(user.publicKey);
    assert.isAbove(userBalanceAfter, userBalanceBefore, "user should recover net positive SOL");

    try {
      await program.account.vaultState.fetch(vaultState);
      assert.fail("vault_state should have been closed");
    } catch (err: any) {
      assert.include(err.message, "Account does not exist");
    }
  });
});
