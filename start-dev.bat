@echo off
echo Starting TradeNXT Development Environment...
echo.

echo Starting Backend Server...
start "Backend" cmd /k "node server.js"

echo Waiting for backend to start...
timeout /t 3 /nobreak > nul

echo Starting Frontend Development Server...
start "Frontend" cmd /k "npm run dev"

echo.
echo ✅ Development environment started!
echo 📱 Frontend: http://localhost:5173
echo 🔧 Backend: http://localhost:5000
echo 🔑 Login: john@gmail.com / john@gmail.com
echo.
echo Press any key to stop all servers...
pause > nul

echo Stopping servers...
taskkill /f /im node.exe 2>nul
echo Development environment stopped.