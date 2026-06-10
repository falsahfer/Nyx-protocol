#!/bin/bash

echo "🔧 Building pSOL Privacy Token Protocol..."

# Clean previous builds
echo "🧹 Cleaning previous builds..."
cargo clean
rm -rf target/

# Check Rust version
echo "🦀 Checking Rust version..."
rustc --version
cargo --version

# Build the program
echo "🏗️  Building Anchor program..."
anchor build

# Check if build was successful
if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
    echo "📦 Program built at: target/deploy/psol_privacy_token.so"
    
    # Show program size
    if [ -f "target/deploy/psol_privacy_token.so" ]; then
        SIZE=$(stat -f%z "target/deploy/psol_privacy_token.so" 2>/dev/null || stat -c%s "target/deploy/psol_privacy_token.so" 2>/dev/null)
        echo "📏 Program size: $SIZE bytes"
    fi
    
    # Generate IDL
    echo "📋 Generating IDL..."
    anchor idl parse --file src/lib.rs --out target/idl/psol_privacy_token.json
    
    echo "🎉 Build completed successfully!"
else
    echo "❌ Build failed!"
    echo "💡 Common solutions:"
    echo "   1. Check Rust version: rustup update"
    echo "   2. Check Anchor version: anchor --version"
    echo "   3. Clean and rebuild: cargo clean && anchor build"
    echo "   4. Check dependencies in Cargo.toml"
    exit 1
fi