$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
  node build.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
  node test.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Model test failed' }
  node rig-test.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Rig test failed' }
  $files = @('dist/ASC27-超算硬件实验室.html','dist/队内训练单.txt','dist/练习A-电力预算.json','dist/练习B-单机排查.json','dist/练习C-机柜排障.json')
  Compress-Archive -LiteralPath $files -DestinationPath 'ASC27-队内训练包.zip' -CompressionLevel Optimal -Force
} finally {
  Pop-Location
}
