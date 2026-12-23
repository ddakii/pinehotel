@echo off
cd /d "%~dp0"
echo Open http://127.0.0.1:43785/ or your configured port. Keep this window open.
node --env-file-if-exists=.env server.mjs
pause
