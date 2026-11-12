@echo off
rem Atalho do ambiente SERCO. Chama scripts\serco.ps1 sem esbarrar na politica de execucao do Windows.
rem Uso: .\serco subir | atualizar | banco | zerar-banco | parar | status | logs
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\serco.ps1" %*
