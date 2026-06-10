#!/bin/bash

# 🚀 pSOL Privacy Token - Code Exploration Guide
# This script helps you navigate and view your codebase in the terminal

echo "🔍 pSOL Privacy Token - Code Explorer"
echo "======================================"

# Function to show file with syntax highlighting if available
show_file() {
    local file="$1"
    echo ""
    echo "📄 File: $file"
    echo "$(printf '=%.0s' {1..80})"
    
    if command -v bat &> /dev/null; then
        bat "$file" --style=numbers,changes,header
    elif command -v highlight &> /dev/null; then
        highlight "$file" --out-format=ansi
    else
        echo "📝 Content:"
        cat "$file"
    fi
    echo ""
}

# Function to show directory structure
show_tree() {
    local dir="$1"
    local depth="${2:-2}"
    
    echo "📁 Directory Structure: $dir"
    echo "$(printf '=%.0s' {1..50})"
    
    if command -v tree &> /dev/null; then
        tree "$dir" -L "$depth" -I 'node_modules|target|.git'
    else
        find "$dir" -maxdepth "$depth" -type d | sed 's|[^/]*/|  |g'
    fi
    echo ""
}

# Main menu function
show_menu() {
    echo "🎯 What would you like to explore?"
    echo "1. 📋 Project Overview"
    echo "2. 🏗️  Core Program (lib.rs)"
    echo "3. 🔐 Security Layer"
    echo "4. 👤 User Vault System"
    echo "5. 🔄 Relayer Network"
    echo "6. 🎨 Frontend Code"
    echo "7. 🧪 Tests"
    echo "8. 📁 Directory Structure"
    echo "9. 🔍 Search Code"
    echo "0. ❌ Exit"
    echo ""
    read -p "Enter your choice (0-9): " choice
}

# Project overview
show_overview() {
    echo "🚀 pSOL Privacy Token Protocol Overview"
    echo "======================================"
    echo ""
    echo "📊 Project Statistics:"
    echo "- Rust files: $(find src -name "*.rs" | wc -l)"
    echo "- JavaScript files: $(find . -name "*.js" -o -name "*.jsx" | wc -l)"
    echo "- Test files: $(find tests -name "*.rs" 2>/dev/null | wc -l)"
    echo "- Total lines of code: $(find src -name "*.rs" -exec wc -l {} + | tail -1 | awk '{print $1}')"
    echo ""
    echo "🏗️ Main Components:"
    echo "- Core Program: src/lib.rs"
    echo "- Instructions: src/instructions/"
    echo "- Accounts: src/accounts/"
    echo "- State Management: src/state/"
    echo "- Security Layer: src/security/"
    echo "- Frontend: frontend/src/"
    echo "- Integrations: helius-integration/, jito-integration/, octane-integration/"
    echo ""
}

# Core program exploration
explore_core() {
    echo "🏗️ Core Program Structure"
    echo "========================"
    
    show_file "src/lib.rs"
    
    echo "📋 Available Instructions:"
    grep -n "pub fn " src/lib.rs | head -20
    echo ""
    
    echo "🔍 Want to see a specific instruction? (y/n)"
    read -p "> " see_instruction
    
    if [[ $see_instruction == "y" ]]; then
        echo "Available instruction files:"
        ls src/instructions/*.rs | nl
        read -p "Enter number: " inst_num
        inst_file=$(ls src/instructions/*.rs | sed -n "${inst_num}p")
        if [[ -f "$inst_file" ]]; then
            show_file "$inst_file"
        fi
    fi
}

# Security layer exploration
explore_security() {
    echo "🔐 Security Layer"
    echo "================"
    
    show_file "src/security/security.rs"
    
    echo "🛡️ Security Features Found:"
    grep -n "SECURITY FIX\|pub const\|pub fn verify" src/security/security.rs
    echo ""
    
    echo "📋 Error Codes:"
    show_file "src/errors.rs"
}

# User vault system exploration
explore_user_vaults() {
    echo "👤 User Vault System"
    echo "==================="
    
    echo "🏗️ User Vault Structure:"
    show_file "src/accounts/user_vault.rs"
    
    echo "🔍 PDA Management:"
    show_file "src/state/user_vault_pda.rs"
    
    echo "📊 Registry System:"
    show_file "src/accounts/user_vault_registry.rs"
}

# Relayer network exploration
explore_relayers() {
    echo "🔄 Relayer Network"
    echo "=================="
    
    show_file "src/instructions/relayer.rs"
    
    echo "📊 Relayer State Management:"
    show_file "src/state/relayer.rs"
    
    echo "🌐 External Integrations:"
    echo "- Helius: $(ls helius-integration/*.js | wc -l) files"
    echo "- Jito: $(ls jito-integration/*.js | wc -l) files"
    echo "- Octane: $(ls octane-integration/*.js | wc -l) files"
}

# Frontend exploration
explore_frontend() {
    echo "🎨 Frontend Application"
    echo "======================"
    
    show_file "frontend/package.json"
    
    echo "📱 Main App Component:"
    show_file "frontend/src/App.js"
    
    echo "🧩 Available Components:"
    ls frontend/src/components/*.js* | nl
    
    echo "📄 Available Pages:"
    ls frontend/src/pages/*.js | nl
    
    read -p "🔍 Want to see a specific component/page? Enter number (or 0 to skip): " comp_num
    
    if [[ $comp_num -gt 0 ]]; then
        echo "1. Component  2. Page"
        read -p "Choose type: " comp_type
        
        if [[ $comp_type == "1" ]]; then
            comp_file=$(ls frontend/src/components/*.js* | sed -n "${comp_num}p")
        else
            comp_file=$(ls frontend/src/pages/*.js | sed -n "${comp_num}p")
        fi
        
        if [[ -f "$comp_file" ]]; then
            show_file "$comp_file"
        fi
    fi
}

# Tests exploration
explore_tests() {
    echo "🧪 Test Suite"
    echo "============="
    
    echo "📋 Available Test Files:"
    ls tests/*.rs | nl
    
    read -p "🔍 Want to see a specific test file? Enter number (or 0 to skip): " test_num
    
    if [[ $test_num -gt 0 ]]; then
        test_file=$(ls tests/*.rs | sed -n "${test_num}p")
        if [[ -f "$test_file" ]]; then
            show_file "$test_file"
        fi
    fi
    
    echo ""
    echo "🏃 To run tests:"
    echo "cargo test"
    echo "cargo test --test integration_tests"
    echo "cargo test --test security_tests"
}

# Search functionality
search_code() {
    echo "🔍 Code Search"
    echo "=============="
    
    read -p "Enter search term: " search_term
    
    if [[ -n "$search_term" ]]; then
        echo "🔍 Searching for: '$search_term'"
        echo ""
        
        echo "📄 In Rust files:"
        grep -rn "$search_term" src/ --include="*.rs" | head -10
        
        echo ""
        echo "📄 In JavaScript files:"
        grep -rn "$search_term" frontend/src/ --include="*.js" --include="*.jsx" | head -10
        
        echo ""
        echo "📄 In integration files:"
        grep -rn "$search_term" *-integration/ --include="*.js" | head -5
    fi
}

# Quick file viewer
quick_view() {
    local file_path="$1"
    
    if [[ -f "$file_path" ]]; then
        show_file "$file_path"
    else
        echo "❌ File not found: $file_path"
        echo ""
        echo "📁 Available files in current directory:"
        ls -la | head -20
    fi
}

# Main execution
main() {
    # Check if we're in the project directory
    if [[ ! -f "src/lib.rs" ]]; then
        echo "❌ Please run this script from the project root directory"
        echo "📁 Current directory: $(pwd)"
        echo "🔍 Looking for: src/lib.rs"
        exit 1
    fi
    
    # If argument provided, show that file directly
    if [[ $# -gt 0 ]]; then
        quick_view "$1"
        exit 0
    fi
    
    # Interactive mode
    while true; do
        show_menu
        
        case $choice in
            1) show_overview ;;
            2) explore_core ;;
            3) explore_security ;;
            4) explore_user_vaults ;;
            5) explore_relayers ;;
            6) explore_frontend ;;
            7) explore_tests ;;
            8) 
                echo "📁 Full Project Structure:"
                show_tree "." 3
                ;;
            9) search_code ;;
            0) 
                echo "👋 Happy coding!"
                exit 0
                ;;
            *)
                echo "❌ Invalid choice. Please try again."
                ;;
        esac
        
        echo ""
        read -p "Press Enter to continue..."
        clear
    done
}

# Run the main function
main "$@"