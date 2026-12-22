$ErrorActionPreference = "Continue"
$log = "D:\dsh-workspace\hubs-auto\lid-change-log.txt"
"START-ACTIVE $(Get-Date -Format o) elevated=$(([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator))" | Out-File -FilePath $log -Append -Encoding utf8
powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e 2>&1 | Out-File -FilePath $log -Append -Encoding utf8
powercfg /getactivescheme 2>&1 | Out-File -FilePath D:\dsh-workspace\hubs-auto\active-scheme.txt -Encoding utf8
"END-ACTIVE $(Get-Date -Format o)" | Out-File -FilePath $log -Append -Encoding utf8
