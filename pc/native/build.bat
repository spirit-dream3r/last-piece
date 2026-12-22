@echo off
rem Сборка pc\bin\lpcore.dll (нужны Visual Studio Build Tools 2022)
call "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat" >nul
cd /d "%~dp0"
if not exist obj mkdir obj
cl /nologo /utf-8 /std:c++20 /O2 /fp:precise /EHsc /MT /LD /W3 /wd4244 core.cpp /Foobj\ /Fe..\bin\lpcore.dll /link /NOIMPLIB /NOEXP
