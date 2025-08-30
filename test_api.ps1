$body = @{
    model = "gpt-oss:20b"
    messages = @(
        @{
            role = "user"
            content = "Hello"
        }
    )
    parameters = @{
        temperature = 0.7
        top_p = 0.9
        top_k = 40
    }
} | ConvertTo-Json -Depth 3

Write-Host "Testing our Rust server API..."
Write-Host "Request body:"
Write-Host $body

try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/chat" -Method Post -ContentType "application/json" -Body $body
    Write-Host "Success! Response:"
    $response | ConvertTo-Json -Depth 3
} catch {
    Write-Host "API Error: $($_.Exception.Message)"
    if ($_.Exception.Response) {
        Write-Host "Status Code: $($_.Exception.Response.StatusCode)"
    }
}
