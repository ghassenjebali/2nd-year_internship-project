$PDF_DIR = "C:\Users\oumaima\pnid-stage\rag_backend\src\uploads"
$API_URL = "http://localhost:5000/api/documents/process-and-embed"

if (-Not (Test-Path $PDF_DIR)) {
    Write-Host "Error: PDF directory '$PDF_DIR' not found."
    exit 1
}

Get-ChildItem -Path $PDF_DIR -Filter *.pdf | ForEach-Object {
    $filePath = $_.FullName
    $fileName = $_.Name
    Write-Host "Processing file: '$fileName'"

    try {
        $boundary = [System.Guid]::NewGuid().ToString()
        $LF = "`r`n"

        $content = "--$boundary$LF"
        $content += "Content-Disposition: form-data; name=`"file`"; filename=`"$fileName`"$LF"
        $content += "Content-Type: application/pdf$LF$LF"
        $contentBytes = [System.IO.File]::ReadAllBytes($filePath)
        $endBoundary = "$LF--$boundary--$LF"

        $bodyStream = New-Object System.IO.MemoryStream
        $writer = New-Object System.IO.StreamWriter($bodyStream)
        $writer.Write($content)
        $writer.Flush()
        $bodyStream.Write($contentBytes, 0, $contentBytes.Length)
        $writer.Write($endBoundary)
        $writer.Flush()
        $bodyStream.Position = 0

        $req = [System.Net.WebRequest]::Create($API_URL)
        $req.Method = "POST"
        $req.ContentType = "multipart/form-data; boundary=$boundary"
        $req.ContentLength = $bodyStream.Length

        $reqStream = $req.GetRequestStream()
        $bodyStream.CopyTo($reqStream)
        $reqStream.Close()
        $bodyStream.Close()

        $resp = $req.GetResponse()
        $reader = New-Object System.IO.StreamReader($resp.GetResponseStream())
        $responseText = $reader.ReadToEnd()
        $reader.Close()
        $resp.Close()

        Write-Host "Response: $responseText"

    } catch {
        Write-Host "Error uploading file '$fileName': $_"
    }
}

Write-Host "All PDFs have been submitted for processing."
