param(
  [switch]$SkipBuild,
  [switch]$LaunchAfterInstall
)

$ErrorActionPreference = "Stop"

$WorkspaceRoot = Split-Path -Parent $PSScriptRoot
$InstallRoot   = Join-Path $env:LOCALAPPDATA "Dor.Cut"
$AppDir        = Join-Path $InstallRoot "app"
$DistTarget    = Join-Path $AppDir "dist"
$IconPath      = Join-Path $InstallRoot "Dor.Cut.ico"
$LauncherVbs   = Join-Path $InstallRoot "launch-dorcut.vbs"
$VersionJson   = Join-Path $AppDir "version.json"
$Port          = 18641

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Dor.Cut 图像处理 — 本地桌面版安装与一键同步升级通道" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Build latest production bundle in workspace unless -SkipBuild is passed
if (-not $SkipBuild) {
  Write-Host "[1/4] 正在编译最新 Dor.Cut 前端应用..." -ForegroundColor Yellow
  Push-Location $WorkspaceRoot
  try {
    & npm run build
    if ($LASTEXITCODE -ne 0) {
      throw "npm run build 编译失败，请检查源码报错信息。"
    }
  } finally {
    Pop-Location
  }
} else {
  Write-Host "[1/4] 跳过重复编译，直接使用现有 dist 产物..." -ForegroundColor DarkGray
}

$SrcDist = Join-Path $WorkspaceRoot "dist"
if (-not (Test-Path (Join-Path $SrcDist "index.html"))) {
  throw "未找到编译产物 $SrcDist\index.html"
}

# 2. Prepare LocalAppData directories (preserving user profile/localStorage across upgrades!)
Write-Host "[2/4] 正在同步本地程序包至 $InstallRoot ..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path $AppDir | Out-Null

if (Test-Path $DistTarget) {
  Remove-Item -Recurse -Force $DistTarget
}
Copy-Item -Recurse -Force $SrcDist $DistTarget
Copy-Item -Force (Join-Path $PSScriptRoot "local-desktop-host.mjs") (Join-Path $AppDir "local-desktop-host.mjs")

$NodeExe = (Get-Command node -ErrorAction Stop).Source
$PkgJson = Get-Content (Join-Path $WorkspaceRoot "package.json") -Raw -Encoding UTF8 | ConvertFrom-Json
$VersionMeta = @{
  name            = "Dor.Cut 图像处理"
  version         = $PkgJson.version
  buildTime       = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
  sourceWorkspace = $WorkspaceRoot
  installRoot     = $InstallRoot
  port            = $Port
}
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($VersionJson, ($VersionMeta | ConvertTo-Json -Depth 4), $Utf8NoBom)

# 3. Generate custom darkroom/amber crop .ico icon via .NET System.Drawing
Write-Host "[3/4] 正在生成专属桌面图标、清理冗余缓存并配置无黑框启动器..." -ForegroundColor Yellow
Add-Type -AssemblyName System.Drawing
$Bmp = New-Object System.Drawing.Bitmap(64, 64)
$G = [System.Drawing.Graphics]::FromImage($Bmp)
$G.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
# Darkroom background #0B0D10
$G.Clear([System.Drawing.Color]::FromArgb(255, 11, 13, 16))

# Outer crisp zinc frame #27272A
$FramePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 39, 39, 42), 2.0)
$G.DrawRectangle($FramePen, 3, 3, 58, 58)

# Subtle 3x3 rule-of-thirds hairlines
$GridPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(95, 244, 244, 245), 1.0)
$G.DrawLine($GridPen, 24, 15, 24, 49)
$G.DrawLine($GridPen, 40, 15, 40, 49)
$G.DrawLine($GridPen, 15, 24, 49, 24)
$G.DrawLine($GridPen, 15, 40, 49, 40)

# Inner amber crop rectangle #F59E0B
$CropPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(230, 245, 158, 11), 2.0)
$G.DrawRectangle($CropPen, 15, 15, 34, 34)

# Bright amber corner viewfinder brackets #FBBF24
$BracketPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 251, 191, 36), 3.0)
# Top-left
$G.DrawLine($BracketPen, 9, 19, 9, 9)
$G.DrawLine($BracketPen, 9, 9, 19, 9)
# Top-right
$G.DrawLine($BracketPen, 45, 9, 55, 9)
$G.DrawLine($BracketPen, 55, 9, 55, 19)
# Bottom-left
$G.DrawLine($BracketPen, 9, 45, 9, 55)
$G.DrawLine($BracketPen, 9, 55, 19, 55)
# Bottom-right
$G.DrawLine($BracketPen, 45, 55, 55, 55)
$G.DrawLine($BracketPen, 55, 55, 55, 45)

$FramePen.Dispose()
$GridPen.Dispose()
$CropPen.Dispose()
$BracketPen.Dispose()
$G.Dispose()

$PngStream = New-Object System.IO.MemoryStream
$Bmp.Save($PngStream, [System.Drawing.Imaging.ImageFormat]::Png)
$PngBytes = $PngStream.ToArray()
$PngStream.Dispose()
$Bmp.Dispose()

$IcoStream = [System.IO.File]::Open($IconPath, [System.IO.FileMode]::Create)
$Writer = New-Object System.IO.BinaryWriter($IcoStream)
$Writer.Write([uint16]0)
$Writer.Write([uint16]1)
$Writer.Write([uint16]1)
$Writer.Write([byte]64)
$Writer.Write([byte]64)
$Writer.Write([byte]0)
$Writer.Write([byte]0)
$Writer.Write([uint16]1)
$Writer.Write([uint16]32)
$Writer.Write([uint32]$PngBytes.Length)
$Writer.Write([uint32]22)
$Writer.Write($PngBytes)
$Writer.Close()
$IcoStream.Close()

# Detect Chrome first, then Edge
$BrowserCandidates = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
)
$BrowserExe = $BrowserCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
$IsChrome = $BrowserExe -and ($BrowserExe -match "chrome\.exe$")
if ($IsChrome) {
  $ProfileDir    = Join-Path $InstallRoot "profile-chrome"
  $UnusedProfile = Join-Path $InstallRoot "profile"
} else {
  $ProfileDir    = Join-Path $InstallRoot "profile"
  $UnusedProfile = Join-Path $InstallRoot "profile-chrome"
}
New-Item -ItemType Directory -Force -Path $ProfileDir | Out-Null

if (Test-Path $UnusedProfile) {
  Remove-Item -Recurse -Force $UnusedProfile -ErrorAction SilentlyContinue
}

# Prune transient Chromium caches while strictly preserving Local Storage & Preferences
$TransientRelPaths = @(
  "ActorSafetyLists",
  "BrowserMetrics",
  "CertificateRevocation",
  "Crashpad",
  "GPUPersistentCache",
  "GraphiteDawnCache",
  "GrShaderCache",
  "hyphen-data",
  "OnDeviceHeadSuggestModel",
  "optimization_guide_model_store",
  "OptimizationHints",
  "PKIMetadata",
  "ShaderCache",
  "Subresource Filter",
  "WasmTtsEngine",
  "ZxcvbnData",
  "component_crx_cache",
  "extensions_crx_cache",
  "Safe Browsing",
  "Default\Cache",
  "Default\Code Cache",
  "Default\Extensions",
  "Default\GPUCache",
  "Default\DawnGraphiteCache",
  "Default\DawnWebGPUCache",
  "Default\Service Worker\CacheStorage",
  "Default\Service Worker\ScriptCache"
)
foreach ($Rel in $TransientRelPaths) {
  $TargetCache = Join-Path $ProfileDir $Rel
  if (Test-Path $TargetCache) {
    Remove-Item -Recurse -Force $TargetCache -ErrorAction SilentlyContinue
  }
}
Get-ChildItem -Path $ProfileDir -Filter "*.pma" -File -ErrorAction SilentlyContinue | ForEach-Object {
  Remove-Item -Force $_.FullName -ErrorAction SilentlyContinue
}

# Configure browser Preferences (disable right-click mouse gestures)
$DefaultProfileDir = Join-Path $ProfileDir "Default"
New-Item -ItemType Directory -Force -Path $DefaultProfileDir | Out-Null
$PrefsPath = Join-Path $DefaultProfileDir "Preferences"
try {
  if (Test-Path $PrefsPath) {
    $PrefsObj = Get-Content $PrefsPath -Raw -Encoding UTF8 | ConvertFrom-Json
  } else {
    $PrefsObj = [PSCustomObject]@{}
  }
  $PrefsObj | Add-Member -NotePropertyName "mouse_gesture" -NotePropertyValue ([PSCustomObject]@{ enabled = $false }) -Force
  $PrefsObj | Add-Member -NotePropertyName "edge_mouse_gesture" -NotePropertyValue ([PSCustomObject]@{ engaged = $false }) -Force
  if (-not $PrefsObj.PSObject.Properties["edge"]) {
    $PrefsObj | Add-Member -NotePropertyName "edge" -NotePropertyValue ([PSCustomObject]@{ mouse_gesture = [PSCustomObject]@{ enabled = $false } }) -Force
  } else {
    $PrefsObj.edge | Add-Member -NotePropertyName "mouse_gesture" -NotePropertyValue ([PSCustomObject]@{ enabled = $false }) -Force
  }
  [System.IO.File]::WriteAllText($PrefsPath, ($PrefsObj | ConvertTo-Json -Depth 32 -Compress), $Utf8NoBom)
} catch {
  # Ignore if browser currently holds a lock on Preferences
}

$HostScriptPath = Join-Path $AppDir "local-desktop-host.mjs"
$VbsContent = @"
Option Explicit
Dim shell, http, url, ready, i, nodeCmd, browserCmd
Set shell = CreateObject("WScript.Shell")
url = "http://127.0.0.1:$Port"

Function CheckReady()
  On Error Resume Next
  Set http = CreateObject("MSXML2.XMLHTTP")
  http.Open "GET", url & "/api/health", False
  http.Send
  If Err.Number = 0 And http.Status = 200 Then
    CheckReady = True
  Else
    CheckReady = False
  End If
  On Error GoTo 0
End Function

If Not CheckReady() Then
  nodeCmd = """$NodeExe"" ""$HostScriptPath"""
  shell.Run nodeCmd, 0, False
  For i = 1 To 28
    WScript.Sleep 120
    If CheckReady() Then Exit For
  Next
End If

"@

if ($BrowserExe) {
  $VbsContent += @"
browserCmd = """$BrowserExe"" --app=" & url & " --window-size=1440,900 --user-data-dir=""$ProfileDir"" --no-first-run --disable-component-update --disable-background-networking --disable-default-apps --disable-sync --disk-cache-size=16777216 --media-cache-size=4194304 --disable-features=Translate,OptimizationHints,OptimizationGuideModelDownloading,msEdgeMouseGestureDefaultEnabled,msEdgeMouseGestureSupported"
shell.Run browserCmd, 1, False
"@
} else {
  $VbsContent += @"
shell.Run url, 1, False
"@
}

Set-Content -Path $LauncherVbs -Value $VbsContent -Encoding Unicode

# 4. Create Desktop & Start Menu shortcuts (.lnk)
Write-Host "[4/4] 正在创建桌面快捷方式与开始菜单升级入口..." -ForegroundColor Yellow
$WshShell = New-Object -ComObject WScript.Shell

$DesktopDir = [Environment]::GetFolderPath("Desktop")
$DesktopShortcutPath = Join-Path $DesktopDir "Dor.Cut 图像处理.lnk"
$Shortcut = $WshShell.CreateShortcut($DesktopShortcutPath)
$Shortcut.TargetPath = "$env:SystemRoot\System32\wscript.exe"
$Shortcut.Arguments = """$LauncherVbs"""
$Shortcut.WorkingDirectory = $InstallRoot
$Shortcut.IconLocation = "$IconPath,0"
$Shortcut.Description = "Dor.Cut 本地图像裁剪、调色滤镜、PDF转图与智能压缩工作台"
$Shortcut.Save()

$StartMenuFolder = Join-Path ([Environment]::GetFolderPath("Programs")) "Dor.Cut"
New-Item -ItemType Directory -Force -Path $StartMenuFolder | Out-Null

$StartAppLnk = $WshShell.CreateShortcut((Join-Path $StartMenuFolder "Dor.Cut 图像处理.lnk"))
$StartAppLnk.TargetPath = "$env:SystemRoot\System32\wscript.exe"
$StartAppLnk.Arguments = """$LauncherVbs"""
$StartAppLnk.WorkingDirectory = $InstallRoot
$StartAppLnk.IconLocation = "$IconPath,0"
$StartAppLnk.Description = "启动 Dor.Cut 本地图像处理桌面工作站"
$StartAppLnk.Save()

$UpgradeBatPath = Join-Path $WorkspaceRoot "一键安装与升级本地软件.bat"
if (Test-Path $UpgradeBatPath) {
  $StartUpgLnk = $WshShell.CreateShortcut((Join-Path $StartMenuFolder "一键同步升级 Dor.Cut.lnk"))
  $StartUpgLnk.TargetPath = $UpgradeBatPath
  $StartUpgLnk.WorkingDirectory = $WorkspaceRoot
  $StartUpgLnk.IconLocation = "$IconPath,0"
  $StartUpgLnk.Description = "从 $WorkspaceRoot 重新编译并升级本地安装的 Dor.Cut 软件"
  $StartUpgLnk.Save()
}

Write-Host ""
Write-Host "本地安装/升级成功！" -ForegroundColor Green
Write-Host "   • 安装位置: $InstallRoot" -ForegroundColor Gray
Write-Host "   • 桌面图标: $DesktopShortcutPath" -ForegroundColor Gray
Write-Host "   • 开始菜单: $StartMenuFolder" -ForegroundColor Gray
Write-Host "   • 升级方式: 1) 双击项目目录《一键安装与升级本地软件.bat》  2) 运行 npm run upgrade:local" -ForegroundColor Gray

if ($LaunchAfterInstall) {
  Start-Process -FilePath "$env:SystemRoot\System32\wscript.exe" -ArgumentList """$LauncherVbs"""
}
