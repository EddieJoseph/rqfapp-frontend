# Delete, copy and move files inside this project, for agents.
#   ./scripts/fs.ps1 rm <./path>... [-Recurse]
#   ./scripts/fs.ps1 cp <./src> <./dst> [-Recurse] [-Force]
#   ./scripts/fs.ps1 mv <./src> <./dst> [-Force]
# Every path must start with ./ or .\ and stay inside the project. All paths are validated
# before anything is changed. There is no trash: deleted files that git doesn't know are gone.
param(
    [Parameter(Position = 0)]
    [string]$Command,

    [Parameter(Position = 1, ValueFromRemainingArguments = $true)]
    [string[]]$Path,

    [switch]$Recurse,
    [switch]$Force
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# Protected paths, case-insensitive. This MUST cover every path that opencode.jsonc protects with an
# "edit" ask rule, otherwise rm/cp/mv would bypass the prompt; change both together (see AGENTS.md).
#   $protectedFolders: root-level folders, protected together with everything below them.
#   $protectedNames:   wildcard patterns matched against every path segment.
$protectedFolders = @('.git', '.github', '.opencode', 'scripts', 'node_modules')
$protectedNames = @('opencode.json*', '.env*', '*.pem', '*.key', '*.pfx', '*.p12', '*.npmrc',
    'package.json', 'package-lock.json', '.eslintrc*', '.babelrc*', 'babel.config.*',
    'vite.config.*', 'eslint.config.*')

$root = [IO.Path]::GetFullPath((Split-Path -Parent $PSScriptRoot)).TrimEnd('\')
$rootPrefix = $root + '\'
$reparse = [int][IO.FileAttributes]::ReparsePoint
$directory = [int][IO.FileAttributes]::Directory

function Get-Attr {
    param([string]$Full)
    try {
        return [int][IO.File]::GetAttributes($Full)
    }
    catch [IO.FileNotFoundException] { return $null }
    catch [IO.DirectoryNotFoundException] { return $null }
}

function Resolve-ProjectPath {
    param([string]$Arg)

    $refuse = { param($rule) throw "refused '$Arg': $rule" }

    if ($Arg -notmatch '^\.[\\/]') { & $refuse 'a path must start with ./ or .\' }
    if ($Arg -notmatch '^[A-Za-z0-9 _.\-/\\@+=,]+\z') {
        & $refuse 'only letters, digits, spaces and _ . - / \ @ + = , are allowed (no .. : * ? [ ] ~ $ quotes or backticks)'
    }

    foreach ($segment in ($Arg -split '[\\/]')) {
        if ($segment -eq '' -or $segment -eq '.') { continue }
        if ($segment -eq '..') { & $refuse "'..' is not allowed" }
        if ($segment.EndsWith('.') -or $segment.EndsWith(' ') -or $segment.StartsWith(' ')) {
            & $refuse "segment '$segment' starts with a space or ends with a dot or space"
        }
        if ($segment -match '^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\..*)?$') {
            & $refuse "segment '$segment' is a Windows device name"
        }
    }

    if ($PWD.Provider.Name -ne 'FileSystem') { throw 'the current location is not a file system folder' }
    $full = [IO.Path]::GetFullPath([IO.Path]::Combine($PWD.ProviderPath, $Arg)).TrimEnd('\')

    if ($full -ne $root -and -not $full.StartsWith($rootPrefix, [StringComparison]::OrdinalIgnoreCase)) {
        & $refuse 'the path is outside the project'
    }

    $rel = if ($full.Length -gt $root.Length) { $full.Substring($rootPrefix.Length) } else { '' }
    $parts = @(if ($rel) { $rel -split '\\' })

    if ($parts.Count -eq 0) { & $refuse 'the project root is protected' }
    if ($protectedFolders -contains $parts[0]) { & $refuse "'$($parts[0])' is protected" }
    foreach ($part in $parts) {
        foreach ($pattern in $protectedNames) {
            if ($part -like $pattern) { & $refuse "'$part' is protected (matches $pattern)" }
        }
    }

    $current = $root
    for ($i = 0; $i -lt $parts.Count; $i++) {
        $current = $current + '\' + $parts[$i]
        $attr = Get-Attr $current
        if ($null -eq $attr) { break }
        if (($attr -band $reparse) -ne 0) { & $refuse "'$($parts[$i])' is a link or junction" }
        if ($i -lt $parts.Count - 1 -and ($attr -band $directory) -eq 0) {
            & $refuse "'$($parts[$i])' is a file, not a folder"
        }
    }

    [pscustomobject]@{ Arg = $Arg; Full = $full; Attr = (Get-Attr $full) }
}

function Find-LinkInTree {
    param([string]$Dir)

    $stack = New-Object System.Collections.Generic.Stack[string]
    $stack.Push($Dir)
    while ($stack.Count -gt 0) {
        $current = $stack.Pop()
        foreach ($entry in [IO.Directory]::GetFileSystemEntries($current)) {
            $attr = Get-Attr $entry
            if ($null -eq $attr) { continue }
            if (($attr -band $reparse) -ne 0) { return $entry }
            if (($attr -band $directory) -ne 0) { $stack.Push($entry) }
        }
    }
    return $null
}

function Assert-NoLinkInTree {
    param($Item)
    $link = Find-LinkInTree $Item.Full
    if ($link) { throw "refused '$($Item.Arg)': the folder contains a link or junction ($link)" }
}

try {
    if ($Command -cnotin @('rm', 'cp', 'mv')) { throw 'usage: fs.ps1 rm|cp|mv <./path>... [-Recurse] [-Force]' }
    if (-not $Path -or $Path.Count -eq 0) { throw "'$Command' needs at least one path" }
    if ($Command -ne 'rm' -and $Path.Count -ne 2) { throw "'$Command' needs exactly two paths: source and destination" }

    $items = @()
    foreach ($arg in $Path) { $items += Resolve-ProjectPath $arg }

    if ($Command -eq 'rm') {
        foreach ($item in $items) {
            if ($null -eq $item.Attr) { throw "'$($item.Arg)' does not exist" }
            if (($item.Attr -band $directory) -ne 0) {
                if (-not $Recurse) { throw "'$($item.Arg)' is a directory, use -Recurse to delete it" }
                Assert-NoLinkInTree $item
            }
        }
        foreach ($a in $items) {
            foreach ($b in $items) {
                if ([object]::ReferenceEquals($a, $b)) { continue }
                if ($a.Full -ieq $b.Full -or $b.Full.StartsWith($a.Full + '\', [StringComparison]::OrdinalIgnoreCase)) {
                    throw "'$($a.Arg)' and '$($b.Arg)' overlap"
                }
            }
        }
        foreach ($item in $items) {
            if ($Recurse) { Remove-Item -LiteralPath $item.Full -Recurse -Force -Confirm:$false }
            else { Remove-Item -LiteralPath $item.Full -Confirm:$false }
            Write-Output "rm $($item.Arg)"
        }
    }
    else {
        $src = $items[0]
        $dst = $items[1]
        $srcIsDir = $null -ne $src.Attr -and ($src.Attr -band $directory) -ne 0

        if ($null -eq $src.Attr) { throw "'$($src.Arg)' does not exist" }
        if ($src.Full -ieq $dst.Full) { throw 'source and destination are the same path' }
        if ($dst.Full.StartsWith($src.Full + '\', [StringComparison]::OrdinalIgnoreCase)) {
            throw "'$($dst.Arg)' is inside '$($src.Arg)'"
        }
        if ($Command -eq 'cp' -and $srcIsDir) {
            if (-not $Recurse) { throw "'$($src.Arg)' is a directory, use -Recurse to copy it" }
            Assert-NoLinkInTree $src
        }
        if ($null -ne $dst.Attr) {
            if (($dst.Attr -band $directory) -ne 0) { throw "'$($dst.Arg)' exists and is a directory (directories are never merged or replaced)" }
            if ($srcIsDir) { throw "'$($dst.Arg)' exists, a directory can't replace a file" }
            if (-not $Force) { throw "'$($dst.Arg)' exists, use -Force to replace a file" }
        }

        $parent = [IO.Path]::GetDirectoryName($dst.Full)
        if ($null -eq (Get-Attr $parent)) { [void][IO.Directory]::CreateDirectory($parent) }

        if ($Command -eq 'cp') {
            if ($srcIsDir) { Copy-Item -LiteralPath $src.Full -Destination $dst.Full -Recurse -Confirm:$false }
            elseif ($Force) { Copy-Item -LiteralPath $src.Full -Destination $dst.Full -Force -Confirm:$false }
            else { Copy-Item -LiteralPath $src.Full -Destination $dst.Full -Confirm:$false }
        }
        else {
            if ($Force) { Move-Item -LiteralPath $src.Full -Destination $dst.Full -Force -Confirm:$false }
            else { Move-Item -LiteralPath $src.Full -Destination $dst.Full -Confirm:$false }
        }
        Write-Output "$Command $($src.Arg) -> $($dst.Arg)"
    }
}
catch {
    [Console]::Error.WriteLine("fs.ps1: $($_.Exception.Message)")
    exit 1
}
exit 0
