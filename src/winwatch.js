/* Windows helpers implemented with PowerShell so no extra native modules are needed.
 *  - FullscreenWatcher: reports whether the foreground window is fullscreen and its exe path
 *  - listRunningApps:   apps that currently have a visible main window
 */
const { spawn, execFile } = require('child_process');
const { EventEmitter } = require('events');

function encode(script) {
  return Buffer.from(script, 'utf16le').toString('base64');
}

const PS = 'powershell.exe';
const PS_ARGS = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand'];

const WATCH_SCRIPT = String.raw`
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type @"
using System; using System.Runtime.InteropServices; using System.Text;
public class QQW {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] public struct MONITORINFO { public int cbSize; public RECT rcMonitor; public RECT rcWork; public uint dwFlags; }
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern IntPtr MonitorFromWindow(IntPtr h, uint f);
  [DllImport("user32.dll")] public static extern bool GetMonitorInfo(IntPtr m, ref MONITORINFO mi);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
}
"@
$last = ''
while ($true) {
  $h = [QQW]::GetForegroundWindow(); $fs = $false; $p = ''
  if ($h -ne [IntPtr]::Zero) {
    $sb = New-Object System.Text.StringBuilder 256
    [void][QQW]::GetClassName($h, $sb, 256); $cls = $sb.ToString()
    $r = New-Object QQW+RECT; [void][QQW]::GetWindowRect($h, [ref]$r)
    $m = [QQW]::MonitorFromWindow($h, 2)
    $mi = New-Object QQW+MONITORINFO; $mi.cbSize = [Runtime.InteropServices.Marshal]::SizeOf($mi)
    [void][QQW]::GetMonitorInfo($m, [ref]$mi)
    if ($cls -ne 'Progman' -and $cls -ne 'WorkerW' -and $cls -ne 'Shell_TrayWnd' -and
        $r.L -le $mi.rcMonitor.L -and $r.T -le $mi.rcMonitor.T -and
        $r.R -ge $mi.rcMonitor.R -and $r.B -ge $mi.rcMonitor.B) { $fs = $true }
    $procId = 0; [void][QQW]::GetWindowThreadProcessId($h, [ref]$procId)
    try { $p = (Get-Process -Id $procId).Path } catch { }
  }
  $line = (@{ fs = $fs; path = "$p" } | ConvertTo-Json -Compress)
  if ($line -ne $last) { [Console]::Out.WriteLine($line); [Console]::Out.Flush(); $last = $line }
  Start-Sleep -Milliseconds 800
}
`;

class FullscreenWatcher extends EventEmitter {
  constructor() { super(); this.proc = null; this.buf = ''; }
  start() {
    if (this.proc || process.platform !== 'win32') return;
    try {
      this.proc = spawn(PS, [...PS_ARGS, encode(WATCH_SCRIPT)], { windowsHide: true });
    } catch (e) { this.proc = null; return; }
    this.proc.stdout.setEncoding('utf8');
    this.proc.stdout.on('data', (d) => {
      this.buf += d;
      let i;
      while ((i = this.buf.indexOf('\n')) >= 0) {
        const line = this.buf.slice(0, i).trim();
        this.buf = this.buf.slice(i + 1);
        if (!line) continue;
        try { this.emit('change', JSON.parse(line)); } catch (_) { /* ignore */ }
      }
    });
    this.proc.on('exit', () => { this.proc = null; });
    this.proc.on('error', () => { this.proc = null; });
  }
  stop() {
    if (this.proc) { try { this.proc.kill(); } catch (_) { } this.proc = null; }
    this.emit('change', { fs: false, path: '' });
  }
}

const LIST_SCRIPT = String.raw`
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$items = Get-Process | Where-Object { $_.MainWindowHandle -ne 0 -and $_.Path } |
  Sort-Object -Property Path -Unique |
  ForEach-Object {
    $desc = $_.Description
    if (-not $desc) { $desc = $_.ProcessName }
    [pscustomobject]@{ name = $desc; path = $_.Path; title = $_.MainWindowTitle }
  }
@($items) | ConvertTo-Json -Compress
`;

function listRunningApps() {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve([]);
    execFile(PS, [...PS_ARGS, encode(LIST_SCRIPT)], { windowsHide: true, maxBuffer: 4 * 1024 * 1024 }, (err, stdout) => {
      if (err) return resolve([]);
      try {
        let v = JSON.parse(stdout.trim() || '[]');
        if (!Array.isArray(v)) v = [v];
        resolve(v.filter((x) => x && x.path));
      } catch (_) { resolve([]); }
    });
  });
}

module.exports = { FullscreenWatcher, listRunningApps };
