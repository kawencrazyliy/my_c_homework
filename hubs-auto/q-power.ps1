$log = "D:\dsh-workspace\hubs-auto\power-query-now.txt"
"=== $(Get-Date -Format o) ===" | Out-File $log -Encoding utf8
powercfg /getactivescheme *>> $log
"--- LID ---" | Out-File $log -Append -Encoding utf8
powercfg /q SCHEME_CURRENT SUB_BUTTONS LIDACTION *>> $log
"--- STANDBY ---" | Out-File $log -Append -Encoding utf8
powercfg /q SCHEME_CURRENT SUB_SLEEP STANDBYIDLE *>> $log
"--- HIBERNATE ---" | Out-File $log -Append -Encoding utf8
powercfg /q SCHEME_CURRENT SUB_SLEEP HIBERNATEIDLE *>> $log
