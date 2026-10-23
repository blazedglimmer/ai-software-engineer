import fs from 'node:fs/promises';
import path from 'node:path';

import { RepositoryWorkspace } from './workspace.js';

const IGNORED_DIRECTORIES = new Set([
  '.git',
  'node_modules',
  '.next',
  'dist',
  'build',
  'coverage',
]);

export async function listFiles(
  workspace: RepositoryWorkspace,
  relativePath = '.',
  maxEntries = 100
): Promise<string[]> {
  const directory = workspace.resolve(relativePath);

  const entries = await fs.readdir(directory, {
    withFileTypes: true,
  });

  const results: string[] = [];

  for (const entry of entries) {
    if (results.length >= maxEntries) {
      break;
    }

    if (IGNORED_DIRECTORIES.has(entry.name)) {
      continue;
    }

    const entryPath = path.join(relativePath, entry.name);

    results.push(entry.isDirectory() ? `${entryPath}/` : entryPath);
  }

  return results;
}
