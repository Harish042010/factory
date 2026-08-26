@echo off
echo ============================================
echo   FactoryMind AI - Starting All Services
echo ============================================
echo.

echo [1/3] Starting ML Service (FastAPI)...
start "FactoryMind ML Service" cmd /c "cd /d H:\ZenX\factory\ml-service && python main.py"
echo       ML Service starting on port 8000...
timeout /t 3 /nobreak >nul

echo [2/3] Starting Backend (Express)...
start "FactoryMind Backend" cmd /c "cd /d H:\ZenX\factory\backend && node server.js"
echo       Backend starting on port 3001...
timeout /t 2 /nobreak >nul

echo [3/3] Starting Frontend (Vite)...
start "FactoryMind Frontend" cmd /c "cd /d H:\ZenX\factory\frontend && npm run dev"
echo       Frontend starting on port 5173...

echo.
echo ============================================
echo   All services started!
echo   Frontend:  http://localhost:5173
echo   Backend:   http://localhost:3001
echo   ML Service: http://localhost:8000
echo ============================================
echo.
pause
