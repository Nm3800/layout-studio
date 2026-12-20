@echo off
setlocal
cd /d "%~dp0"
set "PYTHONUTF8=1"
set "TRANSFORMERS_VERBOSITY=error"
set "RUNTIME=%CD%\.local-ai"
if exist "%RUNTIME%\runtime.txt" set /p "RUNTIME="<"%RUNTIME%\runtime.txt"
set "HF_HOME=%RUNTIME%\hf"
set "UV_CACHE_DIR=%RUNTIME%\uv-cache"
set "UV_PYTHON_INSTALL_DIR=%RUNTIME%\python"
set "PY=%RUNTIME%\ai-env\Scripts\python.exe"
set "BASE=%RUNTIME%\qwen-coder"
set "OPEN=--open"
set "DOWNLOAD="
if /i "%~1"=="--no-open" set "OPEN="
if /i "%~2"=="--no-open" set "OPEN="
if /i "%~1"=="--lora" goto lora
if exist "%PY%" goto ready
where py >nul 2>&1
if not errorlevel 1 (
  py -3 -B -u "frontend-ai\serve.py" --base "%BASE%" %OPEN%
  if errorlevel 1 goto failed
  exit /b 0
)
python -c "import sys;assert sys.version_info >= (3,9)" >nul 2>&1
if not errorlevel 1 (
  python -B -u "frontend-ai\serve.py" --base "%BASE%" %OPEN%
  if errorlevel 1 goto failed
  exit /b 0
)
where uv >nul 2>&1
if errorlevel 1 goto failed
uv run --no-project --python 3.11 python -B -u "frontend-ai\serve.py" --base "%BASE%" %OPEN%
if errorlevel 1 goto failed
exit /b 0
:lora
set "DOWNLOAD=--download"
if not exist "%PY%" goto install
"%PY%" -B -c "import importlib.util as u;assert all(u.find_spec(k) for k in ('torch','transformers','peft','accelerate'))" >nul 2>&1
if not errorlevel 1 goto ready
:install
where uv >nul 2>&1
if errorlevel 1 (
  echo Please install uv first, then reopen this file. See frontend-ai\README.md
  goto failed
)
if not exist "%RUNTIME%" mkdir "%RUNTIME%"
if not exist "%PY%" uv venv --python 3.11 "%RUNTIME%\ai-env"
if errorlevel 1 goto failed
uv pip install --python "%PY%" --index https://download.pytorch.org/whl/cu128 "torch==2.8.0+cu128" -r "frontend-ai\requirements.txt"
if errorlevel 1 goto failed
:ready
if defined DOWNLOAD if not exist "frontend-ai\adapter\adapter_model.safetensors" goto failed
"%PY%" -B -u "frontend-ai\serve.py" --base "%BASE%" %DOWNLOAD% %OPEN%
if errorlevel 1 goto failed
exit /b 0
:failed
echo Startup failed. See frontend-ai\README.md
pause
exit /b 1
