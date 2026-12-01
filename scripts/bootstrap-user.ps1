$ErrorActionPreference = "Stop"

$email = Read-Host "Correo del propietario"
$name = Read-Host "Nombre del propietario"
$securePassword = Read-Host "Contraseña (12 a 128 caracteres)" -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)

try {
  $env:BOOTSTRAP_EMAIL = $email
  $env:BOOTSTRAP_NAME = $name
  $env:BOOTSTRAP_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)

  & npx tsx scripts/bootstrap-user.ts
  if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
  }
}
finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
  Remove-Item Env:BOOTSTRAP_EMAIL -ErrorAction SilentlyContinue
  Remove-Item Env:BOOTSTRAP_NAME -ErrorAction SilentlyContinue
  Remove-Item Env:BOOTSTRAP_PASSWORD -ErrorAction SilentlyContinue
}
