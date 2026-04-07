#!/bin/bash

# iOS Platform Setup Script for KEHi AI Secretary
# This script sets up the iOS platform with all necessary permissions

echo "🍎 Setting up iOS platform for KEHi AI Secretary..."
echo ""

# Check if iOS platform exists
if [ ! -d "ios" ]; then
    echo "📱 Adding iOS platform..."
    npx cap add ios

    if [ $? -eq 0 ]; then
        echo "✅ iOS platform added successfully"
    else
        echo "❌ Failed to add iOS platform"
        exit 1
    fi
else
    echo "✅ iOS platform already exists"
fi

echo ""
echo "📄 Configuring Info.plist permissions..."

# Path to Info.plist
INFO_PLIST="ios/App/App/Info.plist"

if [ -f "$INFO_PLIST" ]; then
    # Backup original Info.plist
    cp "$INFO_PLIST" "${INFO_PLIST}.backup"
    echo "✅ Created backup: ${INFO_PLIST}.backup"

    # Check if template exists
    if [ -f "ios-Info.plist.template" ]; then
        echo "📋 Applying permissions from template..."
        cp "ios-Info.plist.template" "$INFO_PLIST"
        echo "✅ Info.plist updated with all permissions"
    else
        echo "⚠️  Template not found. Please manually configure Info.plist"
        echo "   See COMPLETE_MOBILE_PERMISSIONS_SETUP.md for details"
    fi
else
    echo "⚠️  Info.plist not found at $INFO_PLIST"
fi

echo ""
echo "🔄 Syncing Capacitor..."
npm run capacitor:sync

if [ $? -eq 0 ]; then
    echo "✅ Capacitor synced successfully"
else
    echo "❌ Capacitor sync failed"
    exit 1
fi

echo ""
echo "=================================================="
echo "✅ iOS Setup Complete!"
echo "=================================================="
echo ""
echo "Next steps:"
echo "1. Run: npx cap open ios"
echo "2. In Xcode, configure signing (Team & Bundle ID)"
echo "3. Add capabilities if needed (Background Modes, etc.)"
echo "4. Build and run on device/simulator"
echo ""
echo "📖 For detailed instructions, see:"
echo "   COMPLETE_MOBILE_PERMISSIONS_SETUP.md"
echo ""
