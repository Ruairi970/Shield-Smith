; Compile after expanding the portable archive using scripts/installer.ps1.
[Setup]
AppId=ShieldSmith.CK3.Editor
AppName=ShieldSmith
AppVersion={#ReleaseVersion}
AppPublisher=ShieldSmith
AppPublisherURL=https://github.com/Ruairi970/Shield-Smith
AppSupportURL=https://github.com/Ruairi970/Shield-Smith/issues
DefaultDirName={localappdata}\Programs\ShieldSmith
DefaultGroupName=ShieldSmith
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
WizardStyle=modern
SetupIconFile=..\release\installer\ShieldSmith\ShieldSmith.ico
UninstallDisplayIcon={app}\ShieldSmith.exe
OutputDir=..\release
OutputBaseFilename=ShieldSmith-Setup-x64
Compression=lzma2/fast
SolidCompression=yes
VersionInfoVersion={#FileVersion}
VersionInfoProductName=ShieldSmith
VersionInfoDescription=ShieldSmith coat of arms editor setup

[Tasks]
Name: "desktopicon"; Description: "Create a &desktop shortcut"; Flags: unchecked

[Files]
Source: "..\release\installer\ShieldSmith\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\ShieldSmith"; Filename: "{app}\ShieldSmith.exe"
Name: "{group}\Example projects"; Filename: "{app}\examples"
Name: "{autodesktop}\ShieldSmith"; Filename: "{app}\ShieldSmith.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\ShieldSmith.exe"; Description: "Launch ShieldSmith"; Flags: nowait postinstall skipifsilent
