use anchor_lang::prelude::*;
use crate::{
    state::{RelayerRegistry, RelayerInfo},
    errors::ErrorCode,
};

/// Helper functions for relayer selection and management
impl RelayerRegistry {
    /// Get the best relayer for a user transaction with automatic selection
    pub fn get_optimal_relayer_for_user(
        &self,
        transaction_amount: u64,
        user_preferences: Option<UserRelayerPreferences>,
    ) -> Result<&RelayerInfo> {
        require!(self.auto_selection_enabled, ErrorCode::RelayerSelectionDisabled);
        
        let eligible_relayers = self.get_eligible_relayers(transaction_amount);
        require!(!eligible_relayers.is_empty(), ErrorCode::NoSuitableRelayer);
        
        let preferences = user_preferences.unwrap_or_default();
        
        // Apply user preferences and select the best relayer
        let selected = match preferences.priority {
            RelayerSelectionPriority::Privacy => {
                // For maximum privacy, select randomly
                self.select_random_relayer(&eligible_relayers)
            },
            RelayerSelectionPriority::Cost => {
                // Select the cheapest relayer
                self.select_by_fee(&eligible_relayers)
            },
            RelayerSelectionPriority::Reliability => {
                // Select the most reliable relayer
                self.select_by_reputation(&eligible_relayers)
            },
            RelayerSelectionPriority::Speed => {
                // Select relayer with recent activity (fastest response)
                self.select_by_recent_activity(&eligible_relayers)
            },
            RelayerSelectionPriority::Balanced => {
                // Balanced selection considering all factors
                self.select_balanced(&eligible_relayers)
            },
        };
        
        selected.ok_or(ErrorCode::NoSuitableRelayer.into())
    }
    
    /// Select relayer based on recent activity (for speed)
    fn select_by_recent_activity<'a>(&self, eligible: &[&'a RelayerInfo]) -> Option<&'a RelayerInfo> {
        eligible
            .iter()
            .max_by_key(|r| r.last_activity)
            .copied()
    }
    
    /// Balanced selection considering multiple factors
    fn select_balanced<'a>(&self, eligible: &[&'a RelayerInfo]) -> Option<&'a RelayerInfo> {
        let now = Clock::get().ok()?.unix_timestamp;
        let mut scored_relayers: Vec<(&&'a RelayerInfo, u32)> = eligible
            .iter()
            .map(|relayer| {
                let reputation_score = relayer.reputation_score() as u32;
                let fee_score = (10000 - relayer.fee_rate_bp as u32) / 10; // Lower fee = higher score
                let activity_score = if relayer.last_activity > now - 3600 { 1000 } else { 0 };

                let total_score = reputation_score + fee_score + activity_score;
                (relayer, total_score)
            })
            .collect();

        scored_relayers.sort_by(|a, b| b.1.cmp(&a.1));
        scored_relayers.first().map(|(relayer, _)| **relayer)
    }
    
    /// Get relayer statistics for monitoring
    pub fn get_relayer_stats(&self) -> RelayerRegistryStats {
        let active_relayers = self.relayers.iter().filter(|r| r.is_active).count();
        let total_stake = self.relayers.iter().map(|r| r.stake_amount).sum();
        let avg_fee_rate = if !self.relayers.is_empty() {
            self.relayers.iter().map(|r| r.fee_rate_bp as u64).sum::<u64>() / self.relayers.len() as u64
        } else {
            0
        };
        
        RelayerRegistryStats {
            total_relayers: self.relayers.len() as u16,
            active_relayers: active_relayers as u16,
            total_stake,
            average_fee_rate_bp: avg_fee_rate as u16,
            total_transactions: self.total_relayed_transactions,
            total_fees_collected: self.total_fees_collected,
        }
    }
}

/// User preferences for relayer selection
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub struct UserRelayerPreferences {
    /// Selection priority
    pub priority: RelayerSelectionPriority,
    
    /// Maximum acceptable fee rate in basis points
    pub max_fee_rate_bp: u16,
    
    /// Minimum acceptable reputation score
    pub min_reputation_score: u16,
    
    /// Preferred relayer (if any)
    pub preferred_relayer: Option<Pubkey>,
}

impl Default for UserRelayerPreferences {
    fn default() -> Self {
        Self {
            priority: RelayerSelectionPriority::Balanced,
            max_fee_rate_bp: 100, // 1% max fee
            min_reputation_score: 8000, // 80% minimum reputation
            preferred_relayer: None,
        }
    }
}

/// Relayer selection priority options
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub enum RelayerSelectionPriority {
    /// Maximum privacy (random selection)
    Privacy,
    /// Lowest cost (cheapest fees)
    Cost,
    /// Highest reliability (best reputation)
    Reliability,
    /// Fastest response (most recent activity)
    Speed,
    /// Balanced approach (considers all factors)
    Balanced,
}

/// Statistics about the relayer registry
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub struct RelayerRegistryStats {
    pub total_relayers: u16,
    pub active_relayers: u16,
    pub total_stake: u64,
    pub average_fee_rate_bp: u16,
    pub total_transactions: u64,
    pub total_fees_collected: u64,
}