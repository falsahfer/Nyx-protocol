# Testing Strategy for pSOL Privacy Token Program

## 1. UNIT TESTS

### Core State Functions
- [ ] PrivacyVaultState::calculate_deposit_fee() (0.5% fee)
- [ ] PrivacyVaultState::check_active()
- [ ] PrivacyVaultState::increment_nonce()
- [ ] PrivacyVaultState::check_rate_limit()
- [ ] TokenVaultState::calculate_deposit_fee()
- [ ] RelayerRegistry::select_relayer()
- [ ] RelayerInfo::reputation_score()
- [ ] RelayerInfo::can_handle_amount()

### Security Functions
- [ ] security::verify_pubkey()
- [ ] security::verify_amount()
- [ ] security::verify_proof_nonce()
- [ ] security::verify_fee_basis_points()
- [ ] security::verify_relayer_fee_basis_points() (max 0.5%)
- [ ] security::check_compute_budget()

### Error Handling
- [ ] All error codes trigger correctly
- [ ] Invalid inputs are rejected
- [ ] Overflow/underflow protection works
- [ ] Relayer fee limits enforced

## 2. INTEGRATION TESTS

### Core Privacy Operations
- [ ] Initialize program with valid parameters
- [ ] Initialize program with invalid parameters (should fail)
- [ ] Deposit SOL → mint pSOL (with 0.5% fee calculation)
- [ ] Withdraw pSOL → receive SOL (no fee)
- [ ] Confidential transfer between accounts
- [ ] Fixed denomination deposits

### Multi-Token Support
- [ ] Initialize token vault for USDC
- [ ] Deposit USDC → mint pUSDC
- [ ] Withdraw pUSDC → receive USDC
- [ ] Multiple token vaults simultaneously

### Relayer System
- [ ] Initialize relayer registry
- [ ] Register multiple relayers (fee rates ≤ 0.5%)
- [ ] Reject relayer registration with fee > 0.5%
- [ ] Automatic relayer selection (all algorithms)
- [ ] Execute relayed transactions
- [ ] Update relayer statistics
- [ ] Withdraw relayer earnings
- [ ] Update relayer config with fee validation

### CPI Operations
- [ ] Initialize authorized callers
- [ ] Add/remove authorized programs
- [ ] CPI unwrap SOL by authorized program
- [ ] CPI unwrap tokens by authorized program
- [ ] Reject CPI calls from unauthorized programs

### Administration
- [ ] Update auditor pubkey
- [ ] Update fee rates (protocol fees)
- [ ] Update fee recipient
- [ ] Pause/unpause program
- [ ] Two-step authority change process
- [ ] Emergency controls

## 3. END-TO-END TESTS

### Complete User Workflows
- [ ] New user: deposit → transfer → withdraw (0.5% deposit fee)
- [ ] Multi-token user: deposit SOL + USDC → transfers → withdrawals
- [ ] Relayed transactions: select relayer → execute → verify privacy
- [ ] Fixed denomination privacy flow
- [ ] Cross-program integration via CPI

### Admin Workflows
- [ ] Deploy → initialize → configure → manage
- [ ] Add new token support
- [ ] Manage relayer registry with fee limits
- [ ] Handle emergency situations

## 4. SECURITY TESTS

### Attack Vector Testing
- [ ] Replay attack prevention (nonce verification)
- [ ] Rate limiting bypass attempts
- [ ] Authority escalation attempts
- [ ] Integer overflow/underflow attacks
- [ ] Reentrancy attack prevention
- [ ] Invalid proof data handling
- [ ] Unauthorized CPI calls
- [ ] Relayer fee manipulation attempts

### Access Control
- [ ] Only authority can perform admin functions
- [ ] Only authorized programs can call CPI functions
- [ ] Only relayers can execute relayed transactions
- [ ] User permissions are properly enforced
- [ ] Relayer fee limits cannot be bypassed

### Economic Security
- [ ] Fee calculations are accurate (0.5% protocol fee)
- [ ] No fee bypass mechanisms
- [ ] Relayer stake requirements enforced
- [ ] Relayer fee limits enforced (max 0.5%)
- [ ] Earnings distribution is correct

## 5. PERFORMANCE TESTS

### Compute Limits
- [ ] All instructions stay within compute budget
- [ ] Large proof data handling
- [ ] Maximum relayer registry size
- [ ] Maximum token vault count

### Scalability
- [ ] Performance with many relayers
- [ ] Performance with large transaction volumes
- [ ] Memory usage optimization
- [ ] Account size limits

## 6. EDGE CASE TESTS

### Boundary Conditions
- [ ] Zero amounts (should fail)
- [ ] Maximum amounts (near u64::MAX)
- [ ] Empty proof data
- [ ] Invalid denomination indices
- [ ] Full relayer registry
- [ ] Relayer fees at exactly 0.5% limit

### State Transitions
- [ ] Program state changes (Active → Paused → Upgrading)
- [ ] Authority change edge cases
- [ ] Relayer activation/deactivation
- [ ] Token vault initialization/deinitialization

## 7. COMPLIANCE TESTS

### Auditor Integration
- [ ] Auditor can access required data
- [ ] Compliance reporting functions
- [ ] Auditor key rotation

### Regulatory Requirements
- [ ] Transaction logging
- [ ] Fee reporting (0.5% protocol, ≤0.5% relayer)
- [ ] User identification (where required)

## 8. STRESS TESTS

### High Load Scenarios
- [ ] Rapid successive transactions
- [ ] Multiple simultaneous users
- [ ] Relayer selection under load
- [ ] Network congestion handling

### Resource Exhaustion
- [ ] Maximum account sizes
- [ ] Memory allocation limits
- [ ] Compute unit consumption

## 9. FEE STRUCTURE VALIDATION

### Protocol Fees (0.5%)
- [ ] Deposit fee calculation accuracy
- [ ] Fee recipient receives correct amount
- [ ] No fee on withdrawals
- [ ] No fee on confidential transfers

### Relayer Fees (≤0.5%)
- [ ] Registration rejects fees > 0.5%
- [ ] Configuration updates enforce fee limits
- [ ] Fee calculation accuracy in relayed transactions
- [ ] Fee distribution to relayers

### Fee Edge Cases
- [ ] Minimum transaction amounts
- [ ] Maximum transaction amounts
- [ ] Zero fee scenarios
- [ ] Fee overflow protection