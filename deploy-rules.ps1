# Si il y a erreurs avec npm run deploy:rules

for ($i = 1; $i -le 5; $i++) {
  Write-Host "Tentative $i / 5"
  npm run deploy:rules
  if ($LASTEXITCODE -eq 0) { break }
  Start-Sleep -Seconds 5
}