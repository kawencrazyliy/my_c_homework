$ErrorActionPreference = "Continue"
$log = "D:\dsh-workspace\hubs-auto\lid-change-log.txt"
"START-ALL $(Get-Date -Format o) elevated=$(([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator))" | Out-File -FilePath $log -Append -Encoding utf8
foreach ($s in "381b4222-f694-41f0-9685-ff5bb260df2e","961cc777-2547-4f9d-8174-7d86181b8a7a") {
  "== $s" | Out-File -FilePath $log -Append -Encoding utf8
  powercfg /setacvalueindex $s 4f971e89-eebd-4455-a8de-9e59040e7347 5ca83367-6e45-459f-a27b-476b1d01c936 0 2>&1 | Out-File -FilePath $log -Append -Encoding utf8
  powercfg /setdcvalueindex $s 4f971e89-eebd-4455-a8de-9e59040e7347 5ca83367-6e45-459f-a27b-476b1d01c936 0 2>&1 | Out-File -FilePath $log -Append -Encoding utf8
  powercfg /setacvalueindex $s 238c9fa8-0aad-41ed-83f4-97be242c8f20 29f6c1db-86da-48c5-9fdb-f2b67b1f44da 0 2>&1 | Out-File -FilePath $log -Append -Encoding utf8
}
powercfg /setactive SCHEME_CURRENT 2>&1 | Out-File -FilePath $log -Append -Encoding utf8
"END-ALL $(Get-Date -Format o)" | Out-File -FilePath $log -Append -Encoding utf8
