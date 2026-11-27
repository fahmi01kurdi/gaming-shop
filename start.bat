@echo off
echo ===================================================
echo   Starting Full-Stack Gaming Store Platform...
echo ===================================================
if not exist node_modules (
    echo Installing dependencies for the first time...
    call npm install
)
echo Launching server at http://localhost:3000 ...
start http://localhost:3000
npm start
pause
