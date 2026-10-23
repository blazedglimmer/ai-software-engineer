import fs from 'node:fs/promises';
import path from 'node:path';

import { RepositoryWorkspace } from './workspace.js';

const BLOCKED_FILES = new Set([
  '.env',
  '.env.local',
  '.env.production',
  'id_rsa',
  'id_ed25519',
]);

export async function readFile(
  workspace: RepositoryWorkspace,
  relativePath: string
): Promise<string> {
  const filePath = workspace.resolve(relativePath);

  const basename = path.basename(filePath);

  if (
    BLOCKED_FILES.has(basename) ||
    basename.endsWith('.pem') ||
    basename.endsWith('.key')
  ) {
    throw new Error('Reading potentially sensitive files is not allowed.');
  }

  const stats = await fs.stat(filePath);

  if (!stats.isFile()) {
    throw new Error('The requested path is not a file.');
  }

  const MAX_FILE_SIZE = 100 * 1024;

  if (stats.size > MAX_FILE_SIZE) {
    throw new Error('File is too large to read. Maximum size is 100 KB.');
  }

  return fs.readFile(filePath, 'utf8');
}
