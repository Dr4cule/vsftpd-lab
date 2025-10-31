#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "========================================="
echo "  vsftpd 2.3.4 Backdoor Lab Launcher"
echo "========================================="
echo

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}[ERROR]${NC} Docker is not running!"
    echo "Please start Docker and try again."
    exit 1
fi

echo -e "${GREEN}[*]${NC} Docker is running"
echo

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}[ERROR]${NC} Node.js is not installed!"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo -e "${GREEN}[*]${NC} Node.js is installed"
echo

# Check if the Docker image exists
if ! docker images vsftpd-vulnerable:2.3.4 | grep -q "vsftpd-vulnerable"; then
    echo -e "${YELLOW}[*]${NC} Building Docker image..."
    cd docker
    docker build -t vsftpd-vulnerable:2.3.4 .
    cd ..
    echo -e "${GREEN}[+]${NC} Docker image built successfully"
else
    echo -e "${GREEN}[*]${NC} Docker image already exists"
fi
echo

# Install npm dependencies if needed
if [ ! -d "backend/node_modules" ]; then
    echo -e "${YELLOW}[*]${NC} Installing npm dependencies..."
    cd backend
    npm install
    cd ..
    echo -e "${GREEN}[+]${NC} Dependencies installed"
else
    echo -e "${GREEN}[*]${NC} Dependencies already installed"
fi
echo

# Stop any existing containers
echo -e "${YELLOW}[*]${NC} Cleaning up old containers..."
docker ps -aq --filter "name=vsftpd-lab" | xargs -r docker stop > /dev/null 2>&1
docker ps -aq --filter "name=vsftpd-lab" | xargs -r docker rm > /dev/null 2>&1
echo -e "${GREEN}[+]${NC} Cleanup complete"
echo

# Start the backend server
echo -e "${GREEN}[*]${NC} Starting vsftpd Lab Backend Server..."
echo
echo "========================================="
echo "  Lab is starting on http://localhost:3001"
echo "  Press Ctrl+C to stop the server"
echo "========================================="
echo

cd backend
node server.js
