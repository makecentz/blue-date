# Sets up Stripe for Blue Date and saves the results in Vercel.
# Asks for your Stripe secret key (hidden), creates prices + webhook,
# adds the env values to the Vercel project, and redeploys.
# Windows PowerShell treats CLI progress on stderr as errors, so check exit codes instead.
$ErrorActionPreference = "Continue"
Set-Location (Split-Path $PSScriptRoot -Parent)
$site = "https://blue-date.vercel.app"

$secure = Read-Host "Paste your Stripe secret key (starts with sk_) and press Enter" -AsSecureString
$env:STRIPE_SECRET_KEY = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
if (-not $env:STRIPE_SECRET_KEY.StartsWith("sk_")) { throw "That doesn't look like a Stripe secret key." }

Write-Host "Installing packages..."
cmd /c "npm install --no-audit --no-fund --silent >nul 2>&1"

Write-Host "Creating prices and webhook in Stripe..."
$lines = cmd /c "node scripts/stripe-setup.mjs --webhook $site/api/stripe/webhook 2>&1"
if ($LASTEXITCODE -ne 0) { $lines | Where-Object { $_ -notmatch "sk_" } | Write-Host; throw "Stripe setup failed." }

foreach ($line in $lines) {
  if ($line -match '^([A-Z0-9_]+)=(.+)$') {
    $name = $matches[1]; $value = $matches[2]
    cmd /c "npx --yes vercel@latest env rm $name production --yes >nul 2>&1"
    $tmp = [IO.Path]::GetTempFileName()
    [IO.File]::WriteAllText($tmp, $value)
    cmd /c "npx --yes vercel@latest env add $name production < `"$tmp`" >nul 2>&1"
    if ($LASTEXITCODE -ne 0) { Remove-Item $tmp; throw "Could not save $name in Vercel." }
    Remove-Item $tmp
    Write-Host "Saved $name in Vercel"
  }
}
Remove-Item Env:STRIPE_SECRET_KEY

Write-Host "Redeploying the site..."
cmd /c "npx --yes vercel@latest deploy --prod --yes 2>&1" | Select-String "Aliased|Ready|Error"
Write-Host ""
Write-Host "All done. You can close this window."
Read-Host "Press Enter to close"
