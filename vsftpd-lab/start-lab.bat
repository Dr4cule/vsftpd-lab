@echo off
echo =========================================
echo   vsftpd 2.3.4 Backdoor Lab Launcher
echo =========================================
echo.

REM Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker is not running!
    echo Please start Docker Desktop and try again.
    pause
    exit /b 1
)

echo [*] Docker is running
echo.

REM Check if Node.js is installed
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo [*] Node.js is installed
echo.

REM Check if the Docker image exists
docker images vsftpd-vulnerable:2.3.4 | findstr /C:"vsftpd-vulnerable" >nul
if %errorlevel% neq 0 (
    echo [*] Building Docker image...
    cd docker
    docker build -t vsftpd-vulnerable:2.3.4 .
    cd ..
    echo [+] Docker image built successfully
) else (
    echo [*] Docker image already exists
)
echo.

REM Install npm dependencies if needed
if not exist backend\node_modules (
    echo [*] Installing npm dependencies...
    cd backend
    call npm install
    cd ..
    echo [+] Dependencies installed
) else (
    echo [*] Dependencies already installed
)
echo.

REM Stop any existing containers
echo [*] Cleaning up old containers...
for /f "tokens=*" %%i in ('docker ps -aq --filter "name=vsftpd-lab"') do (
    docker stop %%i >nul 2>&1
    docker rm %%i >nul 2>&1
)
echo [+] Cleanup complete
echo.

REM Start the backend server
echo [*] Starting vsftpd Lab Backend Server...
echo.
echo =========================================
echo   Lab is starting on http://localhost:3001
echo   Press Ctrl+C to stop the server
echo =========================================
echo.

cd backend
node server.js

pause
