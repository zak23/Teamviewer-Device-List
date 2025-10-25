#!/bin/bash

# Enhanced update script with error handling and validation
set -e  # Exit on any error

# Define the custom container name
custom_container_name="teamviewer-devices"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Logging function
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" >&2
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Check if .env file exists
if [ ! -f ".env" ]; then
    error ".env file not found!"
    warning "Please create a .env file based on .env.example"
    warning "Example: cp .env.example .env"
    exit 1
fi

# Check if API_TOKEN is set in .env
if ! grep -q "API_TOKEN=" .env || grep -q "API_TOKEN=your_teamviewer_api_token_here" .env; then
    error "API_TOKEN not properly configured in .env file!"
    warning "Please set a valid TeamViewer API token in your .env file"
    exit 1
fi

log "Starting TeamViewer Device List update process..."

# Check if a container with the specified name is running
if [ "$(docker ps -q -f name=$custom_container_name)" ]; then
    log "Stopping and removing existing container with name $custom_container_name..."
    docker stop $custom_container_name
    docker rm $custom_container_name
elif [ "$(docker ps -aq -f name=$custom_container_name)" ]; then
    log "Removing stopped container with name $custom_container_name..."
    docker rm $custom_container_name
fi

# Pull changes from Git
log "Pulling latest changes from Git..."
if ! git pull; then
    error "Failed to pull changes from Git!"
    exit 1
fi

# Build Docker image with no cache
log "Building Docker image with no cache..."
if ! docker build --no-cache -t teamviewer-devices .; then
    error "Failed to build Docker image!"
    exit 1
fi

# Run Docker container with custom name, volume, port mapping, and restart policy
log "Starting new container..."
if ! docker run --name $custom_container_name -d \
    -p 1236:1236 \
    --restart unless-stopped \
    --env-file .env \
    teamviewer-devices; then
    error "Failed to start container!"
    exit 1
fi

# Wait for container to be healthy
log "Waiting for container to be healthy..."
sleep 10

# Check if container is running
if [ "$(docker ps -q -f name=$custom_container_name)" ]; then
    log "Container started successfully!"
    log "Application should be available at: http://localhost:1236"
    log "Health check endpoint: http://localhost:1236/health"
    
    # Show container logs
    log "Recent container logs:"
    docker logs --tail 20 $custom_container_name
else
    error "Container failed to start!"
    log "Container logs:"
    docker logs $custom_container_name
    exit 1
fi

log "Update process completed successfully!"