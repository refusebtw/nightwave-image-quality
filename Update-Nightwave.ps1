$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
$repo='refusebtw/nightwave-image-quality'
$config=Join-Path $env:LOCALAPPDATA 'NightwaveUpdater\folder.txt'
try {
 $folder=if(Test-Path $config){Get-Content $config -Raw}else{''}
 if(!$folder -or !(Test-Path (Join-Path $folder 'manifest.json'))){
  $dialog=New-Object System.Windows.Forms.FolderBrowserDialog
  $dialog.Description='Choose your EXISTING unpacked Nightwave extension folder'
  if($dialog.ShowDialog() -ne 'OK'){return}; $folder=$dialog.SelectedPath
 }
 $folder=(Resolve-Path $folder).Path
 $old=Get-Content (Join-Path $folder 'manifest.json') -Raw | ConvertFrom-Json
 if($old.name -ne 'Nightwave Image Quality'){throw 'Not a Nightwave extension folder.'}
 New-Item -ItemType Directory -Force (Split-Path $config) | Out-Null
 Set-Content $config $folder -NoNewline
 $temp=Join-Path $env:TEMP ('Nightwave-'+[guid]::NewGuid())
 New-Item -ItemType Directory $temp | Out-Null
 try {
  $zip=Join-Path $temp 'update.zip'
  try {
   $release=Invoke-RestMethod "https://api.github.com/repos/$repo/releases/latest" -TimeoutSec 12
   $asset=$release.assets | Where-Object {$_.name -match '^Nightwave-Image-Quality-v[0-9.]+\.zip$'} | Select-Object -First 1
   if(!$asset){throw 'No release ZIP found'}
   if([version]($release.tag_name.TrimStart('v')) -le [version]$old.version){Write-Host 'Already up to date.';return}
   Invoke-WebRequest -UseBasicParsing $asset.browser_download_url -OutFile $zip -TimeoutSec 90
   if($asset.digest -match '^sha256:([a-fA-F0-9]{64})$'){if((Get-FileHash $zip).Hash -ne $Matches[1]){throw 'Release checksum mismatch'}}
  } catch {
   Write-Host 'Online update unavailable. Select a downloaded Nightwave ZIP.'
   $d=New-Object System.Windows.Forms.OpenFileDialog; $d.Filter='ZIP archives (*.zip)|*.zip'; $d.InitialDirectory=Join-Path $env:USERPROFILE 'Downloads'
   if($d.ShowDialog() -ne 'OK'){return}; Copy-Item $d.FileName $zip -Force
  }
  $stage=Join-Path $temp 'stage'; Expand-Archive $zip $stage
  $new=Get-Content (Join-Path $stage 'manifest.json') -Raw | ConvertFrom-Json
  if($new.name -ne $old.name -or $new.manifest_version -ne 3){throw 'Invalid extension package'}
  if([version]$new.version -le [version]$old.version){throw 'Selected package is not newer than installed version'}
  $backup=Join-Path (Split-Path $config) ('backup-'+$old.version+'-'+(Get-Date -Format yyyyMMddHHmmss))
  Copy-Item $folder $backup -Recurse
  try {Get-ChildItem $stage -Force | Copy-Item -Destination $folder -Recurse -Force} catch {Get-ChildItem $backup -Force | Copy-Item -Destination $folder -Recurse -Force;throw}
  Write-Host "Updated $($old.version) to $($new.version). Backup: $backup"
  Write-Host 'Open chrome://extensions and click Reload on Nightwave, then refresh the reader.'
  try {
   $chrome = @((Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),(Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'),(Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')) | Where-Object {Test-Path $_} | Select-Object -First 1
   if(!$chrome){$cmd=Get-Command chrome.exe -ErrorAction SilentlyContinue;if($cmd){$chrome=$cmd.Source}}
   if(!$chrome){throw 'Chrome executable not found'}
   Start-Process -FilePath $chrome -ArgumentList 'chrome://extensions/'
  } catch {Write-Host 'Could not open extensions page. Open chrome://extensions manually.' -ForegroundColor Yellow}
 } finally {Remove-Item $temp -Recurse -Force -ErrorAction SilentlyContinue}
} catch {Write-Host "Update failed: $_" -ForegroundColor Red;exit 1}
