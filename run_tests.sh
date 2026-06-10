#!/bin/bash

# Comprehensive test runner for pSOL Privacy Token Program
# This script runs all types of tests and generates reports

set -e

echo "🧪 Starting Comprehensive Test Suite for pSOL Privacy Token Program"
echo "=================================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test results tracking
UNIT_TESTS_PASSED=false
INTEGRATION_TESTS_PASSED=false
SECURITY_TESTS_PASSED=false
PERFORMANCE_TESTS_PASSED=false
E2E_TESTS_PASSED=false

# Create test results directory
mkdir -p test-results

echo -e "${BLUE}📋 Test Configuration:${NC}"
echo "  - Solana Version: $(solana --version)"
echo "  - Rust Version: $(rustc --version)"
echo "  - Anchor Version: $(anchor --version)"
echo ""

# Function to run tests with error handling
run_test_suite() {
    local test_name=$1
    local test_command=$2
    local result_var=$3
    
    echo -e "${YELLOW}🔄 Running $test_name...${NC}"
    
    if eval $test_command > "test-results/${test_name,,}_results.log" 2>&1; then
        echo -e "${GREEN}✅ $test_name PASSED${NC}"
        eval "$result_var=true"
        return 0
    else
        echo -e "${RED}❌ $test_name FAILED${NC}"
        echo "   Check test-results/${test_name,,}_results.log for details"
        eval "$result_var=false"
        return 1
    fi
}

# 1. Unit Tests
echo -e "${BLUE}1️⃣  Unit Tests${NC}"
echo "   Testing individual functions and components..."
run_test_suite "Unit Tests" "cargo test --test unit_tests --verbose" "UNIT_TESTS_PASSED"

# 2. Integration Tests  
echo -e "${BLUE}2️⃣  Integration Tests${NC}"
echo "   Testing component interactions..."
run_test_suite "Integration Tests" "cargo test --test integration_tests --verbose" "INTEGRATION_TESTS_PASSED"

# 3. Security Tests
echo -e "${BLUE}3️⃣  Security Tests${NC}"
echo "   Testing for vulnerabilities and attack vectors..."
run_test_suite "Security Tests" "cargo test --test security_tests --verbose" "SECURITY_TESTS_PASSED"

# 4. Performance Tests
echo -e "${BLUE}4️⃣  Performance Tests${NC}"
echo "   Testing compute limits and resource usage..."
run_test_suite "Performance Tests" "cargo test --test performance_tests --verbose" "PERFORMANCE_TESTS_PASSED"

# 5. End-to-End Tests
echo -e "${BLUE}5️⃣  End-to-End Tests${NC}"
echo "   Testing complete user workflows..."
run_test_suite "E2E Tests" "cargo test --test e2e_tests --verbose" "E2E_TESTS_PASSED"

# 6. Code Coverage (if available)
echo -e "${BLUE}6️⃣  Code Coverage${NC}"
echo "   Generating code coverage report..."
if command -v cargo-tarpaulin &> /dev/null; then
    cargo tarpaulin --out Html --output-dir test-results/coverage --verbose > test-results/coverage.log 2>&1
    echo -e "${GREEN}✅ Coverage report generated in test-results/coverage/${NC}"
else
    echo -e "${YELLOW}⚠️  cargo-tarpaulin not installed, skipping coverage${NC}"
    echo "   Install with: cargo install cargo-tarpaulin"
fi

# 7. Benchmarks (if available)
echo -e "${BLUE}7️⃣  Performance Benchmarks${NC}"
echo "   Running performance benchmarks..."
if [ -f "benches/benchmarks.rs" ]; then
    cargo bench > test-results/benchmark_results.log 2>&1
    echo -e "${GREEN}✅ Benchmarks completed${NC}"
else
    echo -e "${YELLOW}⚠️  No benchmarks found${NC}"
fi

# 8. Clippy Lints
echo -e "${BLUE}8️⃣  Code Quality (Clippy)${NC}"
echo "   Running Clippy lints..."
if cargo clippy --all-targets --all-features -- -D warnings > test-results/clippy_results.log 2>&1; then
    echo -e "${GREEN}✅ Clippy checks PASSED${NC}"
else
    echo -e "${YELLOW}⚠️  Clippy found issues (check test-results/clippy_results.log)${NC}"
fi

# 9. Format Check
echo -e "${BLUE}9️⃣  Code Formatting${NC}"
echo "   Checking code formatting..."
if cargo fmt --all -- --check > test-results/format_results.log 2>&1; then
    echo -e "${GREEN}✅ Code formatting is correct${NC}"
else
    echo -e "${YELLOW}⚠️  Code formatting issues found${NC}"
    echo "   Run 'cargo fmt' to fix formatting"
fi

# Generate Test Summary Report
echo ""
echo "=================================================================="
echo -e "${BLUE}📊 TEST SUMMARY REPORT${NC}"
echo "=================================================================="

# Count passed tests
TOTAL_TESTS=5
PASSED_TESTS=0

if [ "$UNIT_TESTS_PASSED" = true ]; then ((PASSED_TESTS++)); fi
if [ "$INTEGRATION_TESTS_PASSED" = true ]; then ((PASSED_TESTS++)); fi
if [ "$SECURITY_TESTS_PASSED" = true ]; then ((PASSED_TESTS++)); fi
if [ "$PERFORMANCE_TESTS_PASSED" = true ]; then ((PASSED_TESTS++)); fi
if [ "$E2E_TESTS_PASSED" = true ]; then ((PASSED_TESTS++)); fi

echo "Test Results:"
echo "  Unit Tests:        $([ "$UNIT_TESTS_PASSED" = true ] && echo -e "${GREEN}PASSED${NC}" || echo -e "${RED}FAILED${NC}")"
echo "  Integration Tests: $([ "$INTEGRATION_TESTS_PASSED" = true ] && echo -e "${GREEN}PASSED${NC}" || echo -e "${RED}FAILED${NC}")"
echo "  Security Tests:    $([ "$SECURITY_TESTS_PASSED" = true ] && echo -e "${GREEN}PASSED${NC}" || echo -e "${RED}FAILED${NC}")"
echo "  Performance Tests: $([ "$PERFORMANCE_TESTS_PASSED" = true ] && echo -e "${GREEN}PASSED${NC}" || echo -e "${RED}FAILED${NC}")"
echo "  E2E Tests:         $([ "$E2E_TESTS_PASSED" = true ] && echo -e "${GREEN}PASSED${NC}" || echo -e "${RED}FAILED${NC}")"
echo ""
echo "Overall: $PASSED_TESTS/$TOTAL_TESTS test suites passed"

# Generate detailed report
cat > test-results/summary.md << EOF
# pSOL Privacy Token Program - Test Report

Generated on: $(date)

## Test Results Summary

| Test Suite | Status | Details |
|------------|--------|---------|
| Unit Tests | $([ "$UNIT_TESTS_PASSED" = true ] && echo "✅ PASSED" || echo "❌ FAILED") | Individual function testing |
| Integration Tests | $([ "$INTEGRATION_TESTS_PASSED" = true ] && echo "✅ PASSED" || echo "❌ FAILED") | Component interaction testing |
| Security Tests | $([ "$SECURITY_TESTS_PASSED" = true ] && echo "✅ PASSED" || echo "❌ FAILED") | Vulnerability and attack vector testing |
| Performance Tests | $([ "$PERFORMANCE_TESTS_PASSED" = true ] && echo "✅ PASSED" || echo "❌ FAILED") | Resource usage and limits testing |
| E2E Tests | $([ "$E2E_TESTS_PASSED" = true ] && echo "✅ PASSED" || echo "❌ FAILED") | Complete workflow testing |

## Overall Score: $PASSED_TESTS/$TOTAL_TESTS

## Test Coverage Areas

### ✅ Core Privacy Operations
- [x] Program initialization
- [x] SOL deposits with fee calculation
- [x] SOL withdrawals (fee-free)
- [x] Confidential transfers
- [x] Fixed denomination deposits

### ✅ Multi-Token Support
- [x] Token vault initialization
- [x] Token deposits and withdrawals
- [x] Multiple token handling

### ✅ Relayer System
- [x] Relayer registration
- [x] Automatic selection algorithms
- [x] Transaction execution
- [x] Reputation system

### ✅ Security Features
- [x] Replay attack prevention
- [x] Rate limiting
- [x] Access control
- [x] Integer overflow protection
- [x] CPI authorization

### ✅ Administration
- [x] Fee management
- [x] Program state control
- [x] Authority management
- [x] Emergency controls

## Files Generated
- Individual test logs in test-results/
- Coverage report (if available)
- Benchmark results (if available)
- Code quality reports

## Next Steps
$(if [ $PASSED_TESTS -eq $TOTAL_TESTS ]; then
    echo "🎉 All tests passed! Your program is ready for deployment."
else
    echo "🔧 Some tests failed. Review the logs and fix issues before deployment."
fi)
EOF

echo ""
echo "📄 Detailed report saved to: test-results/summary.md"
echo ""

# Final status
if [ $PASSED_TESTS -eq $TOTAL_TESTS ]; then
    echo -e "${GREEN}🎉 ALL TESTS PASSED! Your pSOL Privacy Token Program is ready for deployment.${NC}"
    exit 0
else
    echo -e "${RED}❌ Some tests failed. Please review the logs and fix issues.${NC}"
    exit 1
fi