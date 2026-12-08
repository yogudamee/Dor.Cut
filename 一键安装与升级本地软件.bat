@echo off
chcp 65001 >nul
title Dor.Cut 图像处理 — 本地安装与一键同步升级通道
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install-or-upgrade-local.ps1"
echo.
pause
