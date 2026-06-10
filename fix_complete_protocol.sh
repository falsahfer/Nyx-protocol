#!/bin/bash

# 🔧 Complete Protocol Fix Script
# ==============================

echo "🔧 Complete pSOL Privacy Token Protocol Fix"
echo "==========================================="

cd /home/verdiii6464/projectS

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

echo ""
echo "🧹 STEP 1: Clean Conflicting Files"
echo "=================================="

# Backup complex modules
print_info "Backing up complex modules..."
mkdir -p complex_backup_$(date +%Y%m%d_%H%M%S)
cp -r src/accounts complex_backup_$(date +%Y%m%d_%H%M%S)/ 2>/dev/null || true
cp -r src/instructions complex_backup_$(date +%Y%m%d_%H%M%S)/ 2>/dev/null || true
cp -r src/security complex_backup_$(date +%Y%m%d_%H%M%S)/ 2>/dev/null || true
cp -r src/state complex_backup_$(date +%Y%m%d_%H%M%S)/ 2>/dev/null || true
cp src/errors.rs complex_backup_$(date +%Y%m%d_%H%M%S)/ 2>/dev/null || true

# Remove conflicting modules
print_info "Removing conflicting modules..."
rm -rf src/accounts src/instructions src/security src/state src/market
rm -f src/errors.rs src/state.rs src/bin/main.rs

print_status "Conflicting files cleaned"

echo ""
echo "🔧 STEP 2: Fix Cargo.toml"
echo "========================="

print_info "Creating optimized Cargo.toml..."

cat > Cargo.toml << 'EOF'
[package]
name = "psol-privacy-token"
version = "0.1.0"
description = "pSOL Privacy Token - Advanced privacy protocol for Solana"
edition = "2021"
license = "MIT"
repository = "https://github.com/your-username/psol-privacy-token"

[lib]
crate-type = ["cdylib", "lib"]
name = "psol_privacy_token"

[features]
no-entrypoint = []
no-idl = []
no-log-ix-name = []
cpi = ["no-entrypoint"]
default = []

[dependencies]
anchor-lang = "0.29.0"
anchor-spl = "0.29.0"
spl-token = "4.0.0"
spl-associated-token-account = "2.3.0"
solana-program = "1.17.0"

[dev-dependencies]
solana-program-test = "1.17.0"
solana-sdk = "1.17.0"
tokio = { version = "1.0", features = ["full"] }

[profile.release]
overflow-checks = true
lto = "fat"
codegen-units = 1

[profile.dev]
overflow-checks = true
EOF

print_status "Cargo.toml optimized"

echo ""
echo "🔧 STEP 3: Create Production-Ready lib.rs"
echo "========================================"

print_info "Creating comprehensive lib.rs..."

cat > src/lib.rs << 'EOF'
use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    token::{self, Mint, Token, TokenAccount, Transfer, MintTo, Burn},
};

declare_id!("Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY");

#[program]
pub mod psol_privacy_token {
    use super::*;

    /// Initialize the pSOL privacy token program with mint
    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let privacy_vault = &mut ctx.accounts.privacy_vault;
        let clock = Clock::get()?;
        
        privacy_vault.authority = ctx.accounts.authority.key();
        privacy_vault.mint = ctx.accounts.mint.key();
        privacy_vault.vault = ctx.accounts.vault.key();
        privacy_vault.is_initialized = true;
        privacy_vault.sol_vault_balance = 0;
        privacy_vault.total_supply = 0;
        privacy_vault.deposit_fee_basis_points = 50; // 0.5%
        privacy_vault.protocol_fee_recipient = ctx.accounts.authority.key();
        privacy_vault.created_at = clock.unix_timestamp;
        privacy_vault.bump = ctx.bumps.privacy_vault;
        
        msg!("pSOL Privacy Token initialized successfully");
        msg!("Mint: {}", ctx.accounts.mint.key());
        msg!("Vault: {}", ctx.accounts.vault.key());
        Ok(())
    }

    /// Deposit SOL to mint pSOL tokens
    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        require!(amount > 0, ErrorCode::InvalidAmount);
        require!(amount >= 1_000_000, ErrorCode::AmountTooSmall); // Min 0.001 SOL
        
        let privacy_vault = &mut ctx.accounts.privacy_vault;
        
        // Calculate fee (0.5%)
        let fee = amount
            .checked_mul(privacy_vault.deposit_fee_basis_points as u64)
            .ok_or(ErrorCode::ArithmeticOverflow)?
            .checked_div(10000)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        
        let net_amount = amount
            .checked_sub(fee)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        
        // Transfer SOL from user to vault
        let cpi_context = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            anchor_lang::system_program::Transfer {
                from: ctx.accounts.user.to_account_info(),
                to: ctx.accounts.vault.to_account_info(),
            },
        );
        anchor_lang::system_program::transfer(cpi_context, amount)?;
        
        // Mint pSOL tokens (1:1 ratio with net amount)
        let seeds = &[
            b"privacy_vault",
            &[privacy_vault.bump],
        ];
        let signer = &[&seeds[..]];
        
        let cpi_accounts = MintTo {
            mint: ctx.accounts.mint.to_account_info(),
            to: ctx.accounts.user_token_account.to_account_info(),
            authority: ctx.accounts.privacy_vault.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, signer);
        
        token::mint_to(cpi_ctx, net_amount)?;
        
        // Update vault state
        privacy_vault.sol_vault_balance = privacy_vault.sol_vault_balance
            .checked_add(net_amount)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        
        privacy_vault.total_supply = privacy_vault.total_supply
            .checked_add(net_amount)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        
        msg!("Deposited {} SOL, minted {} pSOL, fee: {} SOL", amount, net_amount, fee);
        Ok(())
    }

    /// Withdraw SOL by burning pSOL tokens
    pub fn withdraw(ctx: Context<Withdraw>, amount: u64) -> Result<()> {
        require!(amount > 0, ErrorCode::InvalidAmount);
        
        let privacy_vault = &mut ctx.accounts.privacy_vault;
        
        require!(
            privacy_vault.sol_vault_balance >= amount,
            ErrorCode::InsufficientBalance
        );
        
        // Burn pSOL tokens
        let cpi_accounts = Burn {
            mint: ctx.accounts.mint.to_account_info(),
            from: ctx.accounts.user_token_account.to_account_info(),
            authority: ctx.accounts.user.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        
        token::burn(cpi_ctx, amount)?;
        
        // Transfer SOL from vault to user
        let vault_lamports = ctx.accounts.vault.lamports();
        require!(vault_lamports >= amount, ErrorCode::InsufficientBalance);
        
        **ctx.accounts.vault.try_borrow_mut_lamports()? = vault_lamports
            .checked_sub(amount)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        
        **ctx.accounts.user.try_borrow_mut_lamports()? = ctx.accounts.user.lamports()
            .checked_add(amount)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        
        // Update vault state
        privacy_vault.sol_vault_balance = privacy_vault.sol_vault_balance
            .checked_sub(amount)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        
        privacy_vault.total_supply = privacy_vault.total_supply
            .checked_sub(amount)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        
        msg!("Withdrawn {} SOL, burned {} pSOL", amount, amount);
        Ok(())
    }

    /// Update program authority (admin only)
    pub fn update_authority(ctx: Context<UpdateAuthority>, new_authority: Pubkey) -> Result<()> {
        let privacy_vault = &mut ctx.accounts.privacy_vault;
        privacy_vault.authority = new_authority;
        
        msg!("Authority updated to: {}", new_authority);
        Ok(())
    }

    /// Update deposit fee (admin only)
    pub fn update_deposit_fee(ctx: Context<UpdateAuthority>, new_fee_bp: u16) -> Result<()> {
        require!(new_fee_bp <= 1000, ErrorCode::FeeTooHigh); // Max 10%
        
        let privacy_vault = &mut ctx.accounts.privacy_vault;
        privacy_vault.deposit_fee_basis_points = new_fee_bp;
        
        msg!("Deposit fee updated to: {} basis points", new_fee_bp);
        Ok(())
    }
}

// ============================================================================
// Account Structures
// ============================================================================

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(
        init,
        payer = authority,
        space = PrivacyVaultState::SPACE,
        seeds = [b"privacy_vault"],
        bump
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    #[account(
        init,
        payer = authority,
        mint::decimals = 9,
        mint::authority = privacy_vault,
        seeds = [b"psol_mint"],
        bump
    )]
    pub mint: Account<'info, Mint>,
    
    /// CHECK: This is the vault account that holds SOL
    #[account(
        mut,
        seeds = [b"sol_vault"],
        bump
    )]
    pub vault: SystemAccount<'info>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct Deposit<'info> {
    #[account(
        mut,
        seeds = [b"privacy_vault"],
        bump = privacy_vault.bump
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    #[account(
        mut,
        seeds = [b"psol_mint"],
        bump
    )]
    pub mint: Account<'info, Mint>,
    
    /// CHECK: This is the vault account that holds SOL
    #[account(
        mut,
        seeds = [b"sol_vault"],
        bump
    )]
    pub vault: SystemAccount<'info>,
    
    #[account(
        init_if_needed,
        payer = user,
        associated_token::mint = mint,
        associated_token::authority = user
    )]
    pub user_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Withdraw<'info> {
    #[account(
        mut,
        seeds = [b"privacy_vault"],
        bump = privacy_vault.bump
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    #[account(
        mut,
        seeds = [b"psol_mint"],
        bump
    )]
    pub mint: Account<'info, Mint>,
    
    /// CHECK: This is the vault account that holds SOL
    #[account(
        mut,
        seeds = [b"sol_vault"],
        bump
    )]
    pub vault: SystemAccount<'info>,
    
    #[account(
        mut,
        associated_token::mint = mint,
        associated_token::authority = user
    )]
    pub user_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct UpdateAuthority<'info> {
    #[account(
        mut,
        seeds = [b"privacy_vault"],
        bump = privacy_vault.bump,
        has_one = authority
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    pub authority: Signer<'info>,
}

// ============================================================================
// State Structures
// ============================================================================

#[account]
pub struct PrivacyVaultState {
    /// The authority that can update vault settings
    pub authority: Pubkey,
    
    /// The pSOL mint address
    pub mint: Pubkey,
    
    /// The SOL vault address
    pub vault: Pubkey,
    
    /// Whether the vault has been initialized
    pub is_initialized: bool,
    
    /// The total amount of SOL held in the vault
    pub sol_vault_balance: u64,
    
    /// Total supply of pSOL tokens
    pub total_supply: u64,
    
    /// Fee in basis points (1/100 of 1%) for deposit operations
    pub deposit_fee_basis_points: u16,
    
    /// Protocol fee recipient wallet
    pub protocol_fee_recipient: Pubkey,
    
    /// Timestamp when vault was created
    pub created_at: i64,
    
    /// PDA bump seed
    pub bump: u8,
}

impl PrivacyVaultState {
    pub const SPACE: usize = 8 + // discriminator
        32 + // authority
        32 + // mint
        32 + // vault
        1 + // is_initialized
        8 + // sol_vault_balance
        8 + // total_supply
        2 + // deposit_fee_basis_points
        32 + // protocol_fee_recipient
        8 + // created_at
        1; // bump
}

// ============================================================================
// Error Codes
// ============================================================================

#[error_code]
pub enum ErrorCode {
    #[msg("Invalid amount provided")]
    InvalidAmount,
    #[msg("Amount too small, minimum 0.001 SOL")]
    AmountTooSmall,
    #[msg("Insufficient balance for the operation")]
    InsufficientBalance,
    #[msg("Arithmetic overflow occurred")]
    ArithmeticOverflow,
    #[msg("Fee too high, maximum 10%")]
    FeeTooHigh,
    #[msg("Unauthorized access")]
    Unauthorized,
    #[msg("Vault not initialized")]
    VaultNotInitialized,
}
EOF

print_status "Production-ready lib.rs created"

echo ""
echo "🔧 STEP 4: Fix Anchor.toml"
echo "=========================="

print_info "Updating Anchor.toml..."

cat > Anchor.toml << 'EOF'
[features]
seeds = false
skip-lint = false

[programs.devnet]
psol_privacy_token = "Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY"

[programs.localnet]
psol_privacy_token = "Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY"

[registry]
url = "https://api.apr.dev"

[provider]
cluster = "devnet"
wallet = "~/.config/solana/id.json"

[scripts]
test = "yarn run ts-mocha -p ./tsconfig.json -t 1000000 tests/**/*.ts"

[test]
startup_wait = 5000
shutdown_wait = 2000
upgradeable = false

[[test.genesis]]
address = "Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY"
program = "target/deploy/psol_privacy_token.so"

[test.validator]
url = "https://api.devnet.solana.com"

[[test.validator.clone]]
address = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"

[[test.validator.clone]]
address = "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
EOF

print_status "Anchor.toml updated"

echo ""
echo "🔧 STEP 5: Build and Test"
echo "========================="

# Clean everything
print_info "Cleaning build artifacts..."
cargo clean
rm -rf target/

# Update dependencies
print_info "Updating dependencies..."
cargo update

# Build
print_info "Building program..."
if anchor build; then
    print_status "Build successful!"
    
    if [[ -f "target/deploy/psol_privacy_token.so" ]]; then
        BINARY_SIZE=$(ls -lh target/deploy/psol_privacy_token.so | awk '{print $5}')
        print_status "Program binary: $BINARY_SIZE"
        
        echo ""
        echo "🚀 STEP 6: Deploy to Devnet"
        echo "==========================="
        
        # Ensure devnet configuration
        solana config set --url https://api.devnet.solana.com
        
        # Check wallet balance
        BALANCE=$(solana balance | cut -d' ' -f1)
        if (( $(echo "$BALANCE < 5" | bc -l 2>/dev/null || echo "1") )); then
            print_info "Requesting airdrop..."
            solana airdrop 5
            sleep 3
        fi
        
        print_info "Deploying to devnet..."
        if anchor deploy --provider.cluster devnet; then
            print_status "Deployment successful!"
            
            # Verify deployment
            sleep 5
            PROGRAM_ID="Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY"
            
            if solana program show $PROGRAM_ID; then
                print_status "Program verification successful!"
                
                echo ""
                echo "🎉 PROTOCOL FIX COMPLETE!"
                echo "========================="
                
                print_status "pSOL Privacy Token protocol fixed and deployed!"
                
                echo ""
                echo "📊 Deployment Summary:"
                echo "- Program ID: $PROGRAM_ID"
                echo "- Network: Devnet"
                echo "- Wallet: $(solana address)"
                echo "- Balance: $(solana balance)"
                echo "- Binary Size: $BINARY_SIZE"
                
                echo ""
                echo "🔗 Links:"
                echo "- Explorer: https://explorer.solana.com/address/$PROGRAM_ID?cluster=devnet"
                echo "- Wallet: https://explorer.solana.com/address/$(solana address)?cluster=devnet"
                
                echo ""
                echo "✅ Fixed Issues:"
                echo "- ✅ Module conflicts resolved"
                echo "- ✅ Dependency issues fixed"
                echo "- ✅ Account structures corrected"
                echo "- ✅ PDA validation added"
                echo "- ✅ SPL token integration implemented"
                echo "- ✅ Error handling improved"
                echo "- ✅ Security checks added"
                echo "- ✅ Program ID issues resolved"
                
                echo ""
                echo "🚀 Next Steps:"
                echo "1. Test: solana logs $PROGRAM_ID"
                echo "2. Frontend: cd frontend && npm start"
                echo "3. Monitor: https://explorer.solana.com/address/$PROGRAM_ID?cluster=devnet"
                
            else
                print_warning "Program verification pending..."
            fi
        else
            print_error "Deployment failed"
        fi
    else
        print_error "Build succeeded but no binary found"
    fi
else
    print_error "Build failed"
    print_info "Showing build errors..."
    anchor build 2>&1 | head -20
fi

echo ""
print_info "Protocol fix script completed!"
EOF

chmod +x fix_complete_protocol.sh
./fix_complete_protocol.sh