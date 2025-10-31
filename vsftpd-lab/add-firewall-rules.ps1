# Add Windows Firewall rules for vsftpd lab
Write-Host "Adding Windows Firewall rules for vsftpd lab..." -ForegroundColor Cyan

# FTP Port 21
New-NetFirewallRule -DisplayName "vsftpd Lab FTP" -Direction Inbound -Protocol TCP -LocalPort 21 -Action Allow -ErrorAction SilentlyContinue
Write-Host "✓ Added rule for port 21 (FTP)" -ForegroundColor Green

# Backdoor Port 6200
New-NetFirewallRule -DisplayName "vsftpd Lab Backdoor" -Direction Inbound -Protocol TCP -LocalPort 6200 -Action Allow -ErrorAction SilentlyContinue
Write-Host "✓ Added rule for port 6200 (Backdoor)" -ForegroundColor Green

# Additional FTP port 2123
New-NetFirewallRule -DisplayName "vsftpd Lab FTP Alt" -Direction Inbound -Protocol TCP -LocalPort 2123 -Action Allow -ErrorAction SilentlyContinue
Write-Host "✓ Added rule for port 2123 (FTP Alt)" -ForegroundColor Green

# Additional Backdoor port 6202
New-NetFirewallRule -DisplayName "vsftpd Lab Backdoor Alt" -Direction Inbound -Protocol TCP -LocalPort 6202 -Action Allow -ErrorAction SilentlyContinue
Write-Host "✓ Added rule for port 6202 (Backdoor Alt)" -ForegroundColor Green

Write-Host "`nFirewall rules added successfully!" -ForegroundColor Green
Write-Host "Now try connecting from Kali: msfconsole -> use exploit/unix/ftp/vsftpd_234_backdoor -> set RHOST 192.168.0.105 -> set RPORT 21 -> exploit" -ForegroundColor Yellow
