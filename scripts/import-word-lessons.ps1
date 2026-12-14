param([string]$SourceDirectory = "$PSScriptRoot/../materials")

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem

function Get-WordText($node, $namespace) {
    $parts = foreach ($part in $node.SelectNodes('.//w:t|.//w:tab|.//w:br', $namespace)) {
        switch ($part.LocalName) {
            'tab' { "`t" }
            'br' { "`n" }
            't' { $part.InnerText }
        }
    }
    return ($parts -join '')
}

$lessons = [ordered]@{}
foreach ($id in 'BIO-C01', 'BIO-C02', 'BIO-C03') {
    $path = Join-Path $SourceDirectory "${id}_SEL.docx"
    $package = [IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $path))
    try {
        if ($package.Entries | Where-Object FullName -Like 'word/media/*') {
            throw "$id contains embedded media. Review and transfer figures before generating this lesson."
        }
        $reader = [IO.StreamReader]::new($package.GetEntry('word/document.xml').Open())
        try { [xml]$doc = $reader.ReadToEnd() } finally { $reader.Dispose() }
    } finally { $package.Dispose() }

    $ns = [Xml.XmlNamespaceManager]::new($doc.NameTable)
    $ns.AddNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main')
    $body = $doc.SelectSingleNode('//w:body', $ns)
    $teacher = [Collections.Generic.List[object]]::new()
    $worksheet = [Collections.Generic.List[object]]::new()
    $group = $teacher
    foreach ($node in $body.ChildNodes) {
        if ($node.LocalName -eq 'p') {
            $content = (Get-WordText $node $ns).Trim()
            if (!$content) { continue }
            if ($content -match '^學生學習單[｜|]') { $group = $worksheet; continue }
            $style = $node.SelectSingleNode('w:pPr/w:pStyle/@w:val', $ns).Value
            $type = if ($style -like 'Heading*' -or $content -match '^([一二三四五六七八九十]+、|活動[一二三四五]|我的反思$)') { 'heading' } else { 'paragraph' }
            $block = @{type = $type; text = $content}
            if ($content.StartsWith('教師備註：')) { $teacher.Add($block) } else { $group.Add($block) }
        } elseif ($node.LocalName -eq 'tbl') {
            $rows = [Collections.Generic.List[object]]::new()
            foreach ($row in $node.SelectNodes('w:tr', $ns)) {
                $cells = foreach ($cell in $row.SelectNodes('w:tc', $ns)) {
                    ($cell.SelectNodes('w:p', $ns) | ForEach-Object { Get-WordText $_ $ns }) -join "`n"
                }
                $rows.Add(@($cells))
            }
            $headers = $rows[0]
            $rows.RemoveAt(0)
            $group.Add(@{type = 'table'; headers = $headers; rows = $rows.ToArray()})
        }
    }
    if (!$teacher.Count -or !$worksheet.Count) { throw "Missing teacher or worksheet content for $id" }
    $lessons[$id] = @{blocks = $teacher.ToArray(); worksheet = $worksheet.ToArray()}
}

$output = '// 由 scripts/import-word-lessons.ps1 轉錄三份教案原件。' + "`nwindow.SEL_WORD_LESSONS = " + ($lessons | ConvertTo-Json -Depth 12 -Compress) + ";`n"
[IO.File]::WriteAllText((Join-Path $PSScriptRoot '../word-lessons.js'), $output)
