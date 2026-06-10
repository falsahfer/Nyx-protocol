# 🚀 Quick Terminal Commands for Code Exploration

# Make the explorer script executable
chmod +x explore_code.sh

# 📋 BASIC FILE VIEWING
# =====================

# View main program file
cat src/lib.rs

# View with line numbers
cat -n src/lib.rs

# View with syntax highlighting (if you have bat installed)
bat src/lib.rs

# View specific sections
head -50 src/lib.rs  # First 50 lines
tail -50 src/lib.rs  # Last 50 lines

# 🔍 DIRECTORY STRUCTURE
# ======================

# Show project structure
tree -L 3 -I 'node_modules|target|.git'

# Or if tree is not available:
find . -type d -not -path '*/.*' -not -path '*/node_modules*' -not -path '*/target*' | head -20

# List all Rust files
find src -name "*.rs" | sort

# List all JavaScript files
find . -name "*.js" -o -name "*.jsx" | grep -v node_modules | sort

# 📊 PROJECT STATISTICS
# =====================

# Count lines of code
echo "Rust files:" && find src -name "*.rs" -exec wc -l {} + | tail -1
echo "JavaScript files:" && find frontend -name "*.js" -exec wc -l {} + | tail -1
echo "Test files:" && find tests -name "*.rs" -exec wc -l {} + | tail -1

# Count total files
echo "Total Rust files: $(find src -name '*.rs' | wc -l)"
echo "Total JS files: $(find frontend -name '*.js' | wc -l)"
echo "Total test files: $(find tests -name '*.rs' | wc -l)"

# 🔍 SEARCH AND GREP
# ==================

# Search for specific functions
grep -rn "pub fn " src/ | head -20

# Search for security-related code
grep -rn "SECURITY FIX" src/

# Search for error handling
grep -rn "ErrorCode::" src/

# Search for specific patterns
grep -rn "confidential_transfer" src/
grep -rn "relayer" src/
grep -rn "user_vault" src/

# Find all instruction definitions
grep -rn "pub fn.*Context" src/lib.rs

# 📄 VIEW SPECIFIC COMPONENTS
# ===========================

# Core program
less src/lib.rs

# Security layer
less src/security/security.rs

# User vault system
less src/accounts/user_vault.rs
less src/state/user_vault_pda.rs

# Relayer system
less src/instructions/relayer.rs
less src/state/relayer.rs

# Error definitions
less src/errors.rs

# State management
less src/state/mod.rs

# 🧪 TESTS
# ========

# View test files
ls tests/
less tests/integration_tests.rs
less tests/security_tests.rs
less tests/user_vault_tests.rs

# 🎨 FRONTEND
# ===========

# Frontend structure
ls frontend/src/
ls frontend/src/components/
ls frontend/src/pages/

# Main app
less frontend/src/App.js

# Package info
less frontend/package.json

# 🌐 INTEGRATIONS
# ===============

# Helius integration
ls helius-integration/
less helius-integration/server.js

# Jito integration
ls jito-integration/
less jito-integration/jito-server.js

# Octane integration
ls octane-integration/
less octane-integration/octane-server.js

# 🔧 INTERACTIVE EXPLORATION
# ==========================

# Use the custom explorer script
./explore_code.sh

# View specific file with the explorer
./explore_code.sh src/lib.rs
./explore_code.sh src/security/security.rs
./explore_code.sh frontend/src/App.js

# 📝 QUICK FILE PREVIEWS
# ======================

# Show first few lines of key files
echo "=== MAIN PROGRAM ==="
head -30 src/lib.rs

echo -e "\n=== SECURITY LAYER ==="
head -30 src/security/security.rs

echo -e "\n=== USER VAULTS ==="
head -30 src/accounts/user_vault.rs

echo -e "\n=== RELAYER SYSTEM ==="
head -30 src/instructions/relayer.rs

echo -e "\n=== ERROR CODES ==="
head -30 src/errors.rs

# 🔍 ADVANCED SEARCH
# ==================

# Find all public functions
grep -rn "pub fn " src/ | cut -d: -f1,3 | sort | uniq

# Find all struct definitions
grep -rn "pub struct " src/

# Find all error codes
grep -rn "#\[msg(" src/errors.rs

# Find all instruction contexts
grep -rn "Context<" src/lib.rs

# Find all PDA derivations
grep -rn "find_program_address" src/

# 📊 CODE ANALYSIS
# ================

# Most common words in code
cat src/**/*.rs | tr ' ' '\n' | sort | uniq -c | sort -nr | head -20

# Function complexity (approximate)
grep -c "if\|match\|for\|while" src/**/*.rs

# Security-related patterns
grep -rn "require!\|check\|verify\|validate" src/ | wc -l

# 🚀 QUICK START COMMANDS
# =======================

# To explore interactively:
./explore_code.sh

# To view main program:
bat src/lib.rs || cat src/lib.rs

# To see project structure:
tree -L 2 || find . -type d -maxdepth 2

# To search for something:
grep -rn "SEARCH_TERM" src/

# To view a specific component:
bat src/accounts/user_vault.rs || cat src/accounts/user_vault.rs