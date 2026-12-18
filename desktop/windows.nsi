Unicode True
Name "Thinkle"
OutFile "..\dist\Thinkle-Windows-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\Thinkle"
RequestExecutionLevel user
Page directory
Page instfiles
Section
SetOutPath "$INSTDIR"
File "..\dist\Thinkle.exe"
SetOutPath "$INSTDIR\game"
File /r "..\dist\game\*"
SetOutPath "$INSTDIR"
WriteUninstaller "$INSTDIR\Uninstall.exe"
CreateShortCut "$SMPROGRAMS\Thinkle.lnk" "$INSTDIR\Thinkle.exe"
WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Thinkle" "DisplayName" "Thinkle"
WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Thinkle" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
Delete "$SMPROGRAMS\Thinkle.lnk"
Delete "$INSTDIR\Thinkle.exe"
Delete "$INSTDIR\Uninstall.exe"
RMDir /r "$INSTDIR\game"
RMDir "$INSTDIR"
DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Thinkle"
SectionEnd
