#!/bin/bash

echo "🚀 Starting TradeNXT Development Environment..."
echo ""

# Function to cleanup background processes
cleanup() {
    echo ""
    echo "🛑 Stopping development servers..."
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    exit 0
}

# Set up trap to cleanup on script exit
trap cleanup SIGINT SIGTERM

echo "📡 Starting Backend Server..."
node server.js &
BACKEND_PID=$!

echo "⏳ Waiting for backend to start..."
sleep 3

echo "🎨 Starting Frontend Development Server..."
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ Development environment started!"
echo "📱 Frontend: http://localhost:5173"
echo "🔧 Backend: http://localhost:5000"
echo "🔑 Login: john@gmail.com / john@gmail.com"
echo ""
echo "Press Ctrl+C to stop all servers..."

# Wait for background processes
wait