#!/bin/bash

# 🎯 IMMEDIATE TERMINAL COMMANDS - Run these now!
# ===============================================

echo "🚀 pSOL Privacy Token - Terminal Code Viewer"
echo "============================================="

# First, let's see where we are
echo "📍 Current directory: $(pwd)"
echo ""

# Check if we're in the right place
if [[ -f "src/lib.rs" ]]; then
    echo "✅ Found project files!"
else
    echo "❌ Not in project directory. Navigate to your project first:"
    echo "cd /home/verdiii6464/projectS"
    exit 1
fi

echo ""
echo "📊 PROJECT OVERVIEW:"
echo "===================="
echo "📁 Rust source files: $(find src -name '*.rs' | wc -l)"
echo "📁 JavaScript files: $(find . -name '*.js' -not -path '*/node_modules/*' | wc -l)"
echo "📁 Test files: $(find tests -name '*.rs' 2>/dev/null | wc -l || echo 0)"
echo "📁 Total lines of Rust code: $(find src -name '*.rs' -exec cat {} \; | wc -l)"

echo ""
echo "🏗️ MAIN PROGRAM STRUCTURE:"
echo "=========================="

# Show the main lib.rs with line numbers
echo "📄 src/lib.rs (first 50 lines):"
echo "--------------------------------"
head -50 src/lib.rs | nl

echo ""
echo "🔍 AVAILABLE INSTRUCTIONS:"
echo "=========================="
grep -n "pub fn " src/lib.rs | head -15

echo ""
echo "📁 DIRECTORY STRUCTURE:"
echo "======================="

# Show directory tree
if command -v tree &> /dev/null; then
    tree -L 2 -I 'node_modules|target|.git'
else
    echo "src/"
    ls src/ | sed 's/^/  ├── /'
    echo "frontend/"
    ls frontend/ | sed 's/^/  ├── /'
    echo "tests/"
    ls tests/ 2>/dev/null | sed 's/^/  ├── /' || echo "  └── (no tests directory)"
fi

echo ""
echo "🔐 SECURITY FEATURES:"
echo "===================="
echo "📄 Security constants found:"
grep -n "pub const.*SECURITY\|MAX_.*FEE\|MIN_.*AMOUNT" src/security/security.rs 2>/dev/null | head -5

echo ""
echo "👤 USER VAULT SYSTEM:"
echo "===================="
echo "📄 User vault files:"
ls src/accounts/user_vault* src/state/user_vault* 2>/dev/null | nl

echo ""
echo "🔄 RELAYER NETWORK:"
echo "=================="
echo "📄 Relayer-related files:"
find src -name "*relayer*" | nl

echo ""
echo "🌐 EXTERNAL INTEGRATIONS:"
echo "========================"
echo "📁 Helius integration: $(ls helius-integration/*.js 2>/dev/null | wc -l) files"
echo "📁 Jito integration: $(ls jito-integration/*.js 2>/dev/null | wc -l) files"
echo "📁 Octane integration: $(ls octane-integration/*.js 2>/dev/null | wc -l) files"

echo ""
echo "🎨 FRONTEND APPLICATION:"
echo "======================="
if [[ -f "frontend/package.json" ]]; then
    echo "📦 Frontend framework: $(grep '"react"' frontend/package.json | cut -d'"' -f4)"
    echo "📁 Components: $(ls frontend/src/components/*.js* 2>/dev/null | wc -l)"
    echo "📁 Pages: $(ls frontend/src/pages/*.js 2>/dev/null | wc -l)"
else
    echo "❌ Frontend not found"
fi

echo ""
echo "🧪 TESTING SUITE:"
echo "================="
if [[ -d "tests" ]]; then
    echo "📄 Test files available:"
    ls tests/*.rs | nl
else
    echo "❌ Tests directory not found"
fi

echo ""
echo "🚀 NEXT STEPS - Choose what to explore:"
echo "======================================="
echo "1. 📋 View main program:           cat src/lib.rs"
echo "2. 🔐 View security layer:         cat src/security/security.rs"
echo "3. 👤 View user vault system:      cat src/accounts/user_vault.rs"
echo "4. 🔄 View relayer network:        cat src/instructions/relayer.rs"
echo "5. 📄 View error definitions:      cat src/errors.rs"
echo "6. 🎨 View frontend app:           cat frontend/src/App.js"
echo "7. 🧪 View integration tests:      cat tests/integration_tests.rs"
echo "8. 🔍 Search for something:        grep -rn 'SEARCH_TERM' src/"
echo "9. 📁 Interactive explorer:        ./explore_code.sh"

echo ""
echo "💡 TIP: Use these commands to explore specific parts:"
echo "   • grep -rn 'confidential_transfer' src/     # Find ZK-proof code"
echo "   • grep -rn 'SECURITY FIX' src/              # Find security enhancements"
echo "   • grep -rn 'pub struct' src/                # Find all data structures"
echo "   • find src -name '*.rs' | xargs wc -l       # Count lines per file"

echo ""
echo "🎯 Ready to explore! Run any of the commands above."