<#
Brings an upstream project into the current fork and checks that our hooks still work.

Run from the ROOT of a fork:
  PoE 1 fork (master):  .\renderer\src\web\addon-core\tools\sync-upstream.ps1 -Remote origin -Upstream master
  PoE 2 fork (poe2):    .\renderer\src\web\addon-core\tools\sync-upstream.ps1 -Remote ee2    -Upstream master

  -DryRun    only fetch and report how far behind the fork is (changes nothing)
  -NoChecks  skip typecheck/lint after the merge

If the merge conflicts, only the "hook" files can conflict (see docs/SYNC.md): fix them,
commit, then run the checks by hand.
#>
param(
  [Parameter(Mandatory = $true)][string]$Remote,
  [string]$Upstream = 'master',
  [switch]$DryRun,
  [switch]$NoChecks
)
$ErrorActionPreference = 'Stop'

function Run([string]$what, [scriptblock]$cmd) {
  & $cmd
  if ($LASTEXITCODE -ne 0) { throw "$what failed (exit $LASTEXITCODE)" }
}

if (git status --porcelain) { throw 'Working tree is not clean: commit or discard changes first.' }
$branch = git branch --show-current
Run 'fetch' { git fetch $Remote }

$behind = [int](git rev-list --count "HEAD..$Remote/$Upstream")
$ahead  = [int](git rev-list --count "$Remote/$Upstream..HEAD")
Write-Host "Branch '$branch' is $behind commit(s) behind and $ahead ahead of $Remote/$Upstream."
if ($DryRun -or $behind -eq 0) { return }

Write-Host "Upstream changes in files we hook into:"
$hooks = @(
  'renderer/src/web/Config.ts', 'renderer/src/web/overlay/OverlayWindow.vue',
  'renderer/src/web/overlay/widget-registry.ts', 'renderer/src/web/settings/SettingsWindow.vue',
  'renderer/src/main.ts', 'main/src/host-files/GameLogWatcher.ts', 'main/src/server.ts',
  'main/electron-builder.yml', 'renderer/eslint.config.mjs', 'renderer/vite.config.mts'
)
git diff --stat "HEAD...$Remote/$Upstream" -- $hooks

git merge --no-edit "$Remote/$Upstream"
if ($LASTEXITCODE -ne 0) {
  Write-Host "`nMerge conflicts in:" -ForegroundColor Yellow
  git diff --name-only --diff-filter=U
  throw 'Resolve the conflicts above (they should be hook files), commit, then run the checks.'
}
Run 'submodule update' { git submodule update --init }

if (-not $NoChecks) {
  Push-Location renderer
  try {
    Run 'npm install' { npm install --no-audit --no-fund }
    Run 'typecheck' { npx vue-tsc --noEmit }
    Run 'lint' { npx eslint src }
  } finally { Pop-Location }
}
Write-Host "Done. Review with 'git log --oneline -5' and push when happy."
