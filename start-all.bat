@echo off
echo ===================================================================
echo  Starting Cloud-Based Smart Waste Collection Monitoring System
echo ===================================================================
echo [1/3] Launching MySQL Server...
start "EcoTrack - MySQL 8.0" cmd /k "%~dp0start-mysql.bat"
timeout /t 3 /nobreak >nul

echo [2/3] Launching Node.js Express Backend API...
start "EcoTrack - Backend API (Port 5000)" cmd /k "%~dp0start-backend.bat"
timeout /t 3 /nobreak >nul

echo [3/3] Launching React Vite Frontend...
start "EcoTrack - Frontend (Port 5173)" cmd /k "%~dp0start-frontend.bat"

echo.
echo All services launched!
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:5000/api/health
echo ===================================================================
