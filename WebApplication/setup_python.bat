@echo off
REM Setup Python virtual environment and install dependencies

echo Setting up Python virtual environment...

REM Check if venv exists
if exist .venv (
    echo Virtual environment already exists.
) else (
    echo Creating virtual environment...
    python -m venv .venv
)

echo Activating virtual environment and installing dependencies...
call .venv\Scripts\activate.bat

echo Installing Python packages...
python -m pip install --upgrade pip
python -m pip install opencv-python-headless numpy==2.4.0

echo.
echo Setup complete! Python dependencies installed in .venv
echo.
pause
