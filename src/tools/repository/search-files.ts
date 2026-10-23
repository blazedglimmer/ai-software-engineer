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

const BLOCKED_FILES = new Set(['.env', '.env.local', '.env.production']);

export async function searchFiles(
  workspace: RepositoryWorkspace,
  query: string,
  relativePath = '.',
  maxResults = 50
): Promise<string[]> {
  if (!query.trim()) {
    throw new Error('Search query cannot be empty.');
  }

  const root = workspace.resolve(relativePath);
  const results: string[] = [];

  async function walk(directory: string): Promise<void> {
    if (results.length >= maxResults) {
      return;
    }

    const entries = await fs.readdir(directory, {
      withFileTypes: true,
    });

    for (const entry of entries) {
      if (results.length >= maxResults) {
        return;
      }

      if (entry.isSymbolicLink() || IGNORED_DIRECTORIES.has(entry.name)) {
        continue;
      }

      const fullPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        await walk(fullPath);
        continue;
      }

      if (
        !entry.isFile() ||
        BLOCKED_FILES.has(entry.name) ||
        entry.name.endsWith('.pem') ||
        entry.name.endsWith('.key')
      ) {
        continue;
      }

      const stats = await fs.stat(fullPath);

      if (stats.size > 100 * 1024) {
        continue;
      }

      const content = await fs.readFile(fullPath, 'utf8');

      const matchingLines = content
        .split(/\r?\n/)
        .map((line, index) => ({
          line: index + 1,
          text: line,
        }))
        .filter(({ text }) => text.toLowerCase().includes(query.toLowerCase()));

      for (const match of matchingLines) {
        if (results.length >= maxResults) {
          return;
        }

        results.push(
          `${path.relative(workspace.root, fullPath)}:${match.line}: ${match.text}`
        );
      }
    }
  }

  await walk(root);

  return results;
}
