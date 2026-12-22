import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));

export function notify(title, message = '') {
  try {
    const p = spawn('powershell.exe', [
      '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(dir, 'notify.ps1'),
      '-Title', String(title).slice(0, 80),
      '-Message', String(message).slice(0, 250),
    ], { detached: true, stdio: 'ignore', windowsHide: true });
    p.unref();
  } catch { /* notification must never break the runner */ }
}
