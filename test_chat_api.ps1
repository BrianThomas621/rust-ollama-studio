$body = @{
    model = "gpt-oss:20b"
    messages = @(
        @{
            role = "user"
            content = "What is a Large Language Model?"
        }
    )
    parameters = @{
        temperature = 0.7
        top_p = 0.9
        top_k = 40
    }
} | ConvertTo-Json -Depth 3

Write-Host "Testing /api/chat endpoint..."
Write-Host "Request body:"
Write-Host $body
Write-Host ""

try {
    Write-Host "Sending request to http://localhost:3000/api/chat..."
    Write-Host "Note: Large models may take several minutes to respond, especially on first load..."
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/chat" -Method Post -ContentType "application/json" -Body $body -TimeoutSec 300
    
    Write-Host "✅ SUCCESS! Response received:"
    $response | ConvertTo-Json -Depth 5
    
} catch {
    Write-Host "❌ ERROR occurred:"
    Write-Host "Exception: $($_.Exception.Message)"
    
    if ($_.Exception.Response) {
        Write-Host "Status Code: $($_.Exception.Response.StatusCode)"
        Write-Host "Status Description: $($_.Exception.Response.StatusDescription)"
    }
    
    if ($_.ErrorDetails) {
        Write-Host "Error Details: $($_.ErrorDetails.Message)"
    }
}
