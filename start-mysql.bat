@echo off
echo Starting MySQL 8.0 Server Daemon on port 3306...
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe" --datadir="%~dp0database\mysql-data" --port=3306 --console
pause
