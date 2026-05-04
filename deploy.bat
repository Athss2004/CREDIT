@echo off
echo 🚀 Preparing Micro-Credit App for deployment...

REM Check if .env exists
if not exist "server\.env" (
    echo ❌ server\.env file not found!
    echo Please copy server\.env.example to server\.env and configure your environment variables.
    pause
    exit /b 1
)

REM Install dependencies and build
echo 📦 Installing dependencies and building...
call npm run build

if %errorlevel% equ 0 (
    echo ✅ Build completed successfully!
    echo.
    echo 📋 Next steps:
    echo 1. Push your code to GitHub
    echo 2. Connect your repository to Render
    echo 3. Set up your MongoDB Atlas database
    echo 4. Configure environment variables in Render:
    echo    - NODE_ENV=production
    echo    - MONGODB_URI=your_mongodb_atlas_connection_string
    echo 5. Deploy!
    echo.
    echo 🌐 Your app will be available at: https://your-app-name.onrender.com
) else (
    echo ❌ Build failed!
    pause
    exit /b 1
)

pause