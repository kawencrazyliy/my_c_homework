$ErrorActionPreference = "Continue"
$log = "D:\dsh-workspace\hubs-auto\power-restore-log.txt"
"START $(Get-Date -Format o) elevated=$(([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator))" | Out-File -FilePath $log -Encoding utf8
powercfg /setdcvalueindex SCHEME_CURRENT 4f971e89-eebd-4455-a8de-9e59040e7347 5ca83367-6e45-459f-a27b-476b1d01c936 1 2>&1 | Out-File -FilePath $log -Append -Encoding utf8
powercfg /setacvalueindex SCHEME_CURRENT 4f971e89-eebd-4455-a8de-9e59040e7347 5ca83367-6e45-459f-a27b-476b1d01c936 0 2>&1 | Out-File -FilePath $log -Append -Encoding utf8
powercfg /setacvalueindex SCHEME_CURRENT SUB_SLEEP STANDBYIDLE 0 2>&1 | Out-File -FilePath $log -Append -Encoding utf8
powercfg /setdcvalueindex SCHEME_CURRENT SUB_SLEEP STANDBYIDLE 180 2>&1 | Out-File -FilePath $log -Append -Encoding utf8
powercfg /setactive SCHEME_CURRENT 2>&1 | Out-File -FilePath $log -Append -Encoding utf8
"--- AFTER ---" | Out-File -FilePath $log -Append -Encoding utf8
powercfg /qh SCHEME_CURRENT 4f971e89-eebd-4455-a8de-9e59040e7347 5ca83367-6e45-459f-a27b-476b1d01c936 2>&1 | Out-File -FilePath $log -Append -Encoding utf8
powercfg /qh SCHEME_CURRENT SUB_SLEEP STANDBYIDLE 2>&1 | Out-File -FilePath $log -Append -Encoding utf8
"END $(Get-Date -Format o)" | Out-File -FilePath $log -Append -Encoding utf8
