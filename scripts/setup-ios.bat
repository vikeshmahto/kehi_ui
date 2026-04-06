@echo off
REM iOS Platform Setup Script for KEHi AI Secretary (Windows)
REM This script sets up the iOS platform with all necessary permissions

echo.
echo 🍎 Setting up iOS platform for KEHi AI Secretary...
echo.

REM Check if iOS platform exists
if not exist "ios" (
    echo 📱 Adding iOS platform...
    call npx cap add ios

    if %errorlevel% equ 0 (
        echo ✅ iOS platform added successfully
    ) else (
        echo ❌ Failed to add iOS platform
        exit /b 1
    )
) else (
    echo ✅ iOS platform already exists
)

echo.
echo 📄 Configuring Info.plist permissions...

REM Path to Info.plist
set INFO_PLIST=ios\App\App\Info.plist

if exist "%INFO_PLIST%" (
    REM Backup original Info.plist
    copy "%INFO_PLIST%" "%INFO_PLIST%.backup" >nul
    echo ✅ Created backup: %INFO_PLIST%.backup

    REM Check if template exists
    if exist "ios-Info.plist.template" (
        echo 📋 Applying permissions from template...
        copy "ios-Info.plist.template" "%INFO_PLIST%" >nul
        echo ✅ Info.plist updated with all permissions
    ) else (
        echo ⚠️  Template not found. Please manually configure Info.plist
        echo    See COMPLETE_MOBILE_PERMISSIONS_SETUP.md for details
    )
) else (
    echo ⚠️  Info.plist not found at %INFO_PLIST%
)

echo.
echo 🔄 Syncing Capacitor...
call npm run capacitor:sync

if %errorlevel% equ 0 (
    echo ✅ Capacitor synced successfully
) else (
    echo ❌ Capacitor sync failed
    exit /b 1
)

echo.
echo ==================================================
echo ✅ iOS Setup Complete!
echo ==================================================
echo.
echo Next steps:
echo 1. Run: npx cap open ios
echo 2. In Xcode, configure signing (Team ^& Bundle ID)
echo 3. Add capabilities if needed (Background Modes, etc.)
echo 4. Build and run on device/simulator
echo.
echo 📖 For detailed instructions, see:
echo    COMPLETE_MOBILE_PERMISSIONS_SETUP.md
echo.

pause
