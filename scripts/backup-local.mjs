import { copyFile, mkdir, readdir, stat } from 'node:fs/promises';
import { resolve, join, basename } from 'node:path';
import { randomUUID } from 'node:crypto';

function loadDotEnv() {
  // Deliberately small parser for this dependency-free backup utility.
  try {
    const fs = requireFs();
    const source = fs.readFileSync(resolve('.env'), 'utf8');
    for (const line of source.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (match && process.env[match[1]] === undefined) {
        process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
      }
    }
  } catch { /* .env is optional */ }
}
function requireFs() {
  // Imported synchronously only for the tiny .env parse above.
  return fsSync;
}
import fsSync from 'node:fs';

loadDotEnv();
const sources = [
  process.env.DATA_FILE || './data/projects.json',
  process.env.ACCOUNTS_FILE || './data/accounts.json',
  process.env.ASSISTANT_FILE || './data/assistant.json',
].map((path) => resolve(path));

const backupRoot = resolve(process.env.BACKUP_DIR || './data/backups');
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const target = join(backupRoot, `briefready-${timestamp}-${randomUUID().slice(0, 8)}`);
await mkdir(target, { recursive: true });
let copied = 0;
for (const source of sources) {
  try {
    const info = await stat(source);
    if (!info.isFile()) continue;
    const dest = join(target, basename(source));
    await copyFile(source, dest);
    copied += 1;
    console.log(`Backed up ${source} → ${dest}`);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
if (!copied) {
  await readdir(target); // confirm the destination exists and is readable
  console.log('No runtime data files exist yet. An empty backup folder was created.');
} else {
  console.log(`\nBackup complete: ${target}`);
}
