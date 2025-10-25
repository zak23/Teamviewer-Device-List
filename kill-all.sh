#!/bin/bash

# Simple Kill Script for Node.js Server
echo "Killing all Node.js processes..."

# Kill all node processes
sudo pkill -9 node

# Kill processes on specific ports
sudo lsof -ti:1238 | xargs sudo kill -9 2>/dev/null
sudo lsof -ti:1236 | xargs sudo kill -9 2>/dev/null
sudo lsof -ti:1237 | xargs sudo kill -9 2>/dev/null

echo "Done! All Node.js processes killed."
echo "You can now run: npm start"

