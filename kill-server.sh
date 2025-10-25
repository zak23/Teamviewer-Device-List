#!/bin/bash

# Kill Server Script - Forcefully terminate all Node.js processes
# Usage: ./kill-server.sh

echo "🔥 KILLING ALL NODE.JS PROCESSES..."

# Kill all node processes (more aggressive)
echo "📋 Finding all Node.js processes..."
ps aux | grep -E "(node|npm)" | grep -v grep

echo ""
echo "💀 Killing all Node.js processes..."

# Method 1: Kill by process name
pkill -f "node server.js" 2>/dev/null || echo "No 'node server.js' processes found"
pkill -f "npm start" 2>/dev/null || echo "No 'npm start' processes found"
pkill -f "node.*server" 2>/dev/null || echo "No node server processes found"

# Method 2: Kill all node processes (more aggressive)
pkill -9 node 2>/dev/null || echo "No node processes to kill"

# Method 3: Kill by port (if process is still running on port 1238)
echo "🔍 Checking port 1238..."
PORT_PID=$(lsof -ti:1238 2>/dev/null)
if [ ! -z "$PORT_PID" ]; then
    echo "💀 Killing process on port 1238 (PID: $PORT_PID)"
    kill -9 $PORT_PID 2>/dev/null || echo "Failed to kill process on port 1238"
else
    echo "✅ Port 1238 is free"
fi

# Method 4: Kill by port range (1236-1240)
echo "🔍 Checking ports 1236-1240..."
for port in 1236 1237 1238 1239 1240; do
    PORT_PID=$(lsof -ti:$port 2>/dev/null)
    if [ ! -z "$PORT_PID" ]; then
        echo "💀 Killing process on port $port (PID: $PORT_PID)"
        kill -9 $PORT_PID 2>/dev/null || echo "Failed to kill process on port $port"
    else
        echo "✅ Port $port is free"
    fi
done

# Wait a moment for processes to die
echo "⏳ Waiting for processes to terminate..."
sleep 2

# Verify everything is killed
echo ""
echo "🔍 Verifying all processes are killed..."
REMAINING=$(ps aux | grep -E "(node|npm)" | grep -v grep | grep -v "$$")
if [ -z "$REMAINING" ]; then
    echo "✅ All Node.js processes successfully killed!"
else
    echo "⚠️  Some processes may still be running:"
    echo "$REMAINING"
    echo ""
    echo "🔄 Attempting final cleanup..."
    echo "$REMAINING" | awk '{print $2}' | xargs kill -9 2>/dev/null || echo "Final cleanup completed"
fi

# Check ports one more time
echo ""
echo "🔍 Final port check..."
for port in 1236 1237 1238 1239 1240; do
    PORT_PID=$(lsof -ti:$port 2>/dev/null)
    if [ ! -z "$PORT_PID" ]; then
        echo "⚠️  Port $port still occupied by PID: $PORT_PID"
    else
        echo "✅ Port $port is free"
    fi
done

echo ""
echo "🎯 SERVER KILL COMPLETE!"
echo "You can now run: npm start"

