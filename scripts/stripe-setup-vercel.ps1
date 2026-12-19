# Sets up Stripe for Blue Date and saves the results in Vercel.
# Asks for your Stripe secret key (hidden), creates prices + webhook,
# adds the env values to the Vercel project, and redeploys.
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)
$site = "https://blue-date.vercel.app"

$secure = Read-Host "Paste your Stripe secret key (starts with sk_) and press Enter" -AsSecureString
$env:STRIPE_SECRET_KEY = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
if (-not $env:STRIPE_SECRET_KEY.StartsWith("sk_")) { throw "That doesn't look like a Stripe secret key." }

Write-Host "Installing packages..."
npm install --no-audit --no-fund --silent | Out-Null

Write-Host "Creating prices and webhook in Stripe..."
$lines = node scripts/stripe-setup.mjs --webhook "$site/api/stripe/webhook"
if ($LASTEXITCODE -ne 0) { throw "Stripe setup failed." }

foreach ($line in $lines) {
  if ($line -match '^([A-Z0-9_]+)=(.+)$') {
    $name = $matches[1]; $value = $matches[2]
    npx --yes vercel@latest env rm $name production --yes 2>$null | Out-Null
    $tmp = [IO.Path]::GetTempFileName()
    [IO.File]::WriteAllText($tmp, $value)
    cmd /c "npx --yes vercel@latest env add $name production < `"$tmp`"" | Out-Null
    Remove-Item $tmp
    Write-Host "Saved $name in Vercel"
  }
}
Remove-Item Env:STRIPE_SECRET_KEY

Write-Host "Redeploying the site..."
npx --yes vercel@latest deploy --prod --yes | Select-String "Aliased|Ready"
Write-Host ""
Write-Host "All done. You can close this window."
Read-Host "Press Enter to close"
