@echo off
title Game Tree Construction Server

echo ================================================
echo    Game Tree Construction Tool - Starting...
echo ================================================

:: Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js not found. Please install Node.js first.
    echo Download from: https://nodejs.org/
    pause
    exit /b 1
)

echo Node.js version:
node --version

:: Check if dependencies are installed
if not exist "node_modules" (
    echo.
    echo Installing dependencies...
    npm install
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
    echo Dependencies installed successfully
)

echo.
echo Starting server...
echo Frontend: http://localhost:3000
echo Admin: http://localhost:3000/admin
echo.
echo Press Ctrl+C to stop the server
echo ================================================

:: Start the server
node server.js

pause