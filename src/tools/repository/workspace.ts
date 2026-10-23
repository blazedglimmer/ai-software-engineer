import path from 'node:path';

export class RepositoryWorkspace {
  readonly root: string;

  constructor(root: string) {
    this.root = path.resolve(root);
  }

  resolve(relativePath: string): string {
    if (path.isAbsolute(relativePath)) {
      throw new Error('Absolute paths are not allowed.');
    }

    const resolved = path.resolve(this.root, relativePath);

    const relative = path.relative(this.root, resolved);

    if (
      relative === '..' ||
      relative.startsWith(`..${path.sep}`) ||
      path.isAbsolute(relative)
    ) {
      throw new Error('Path is outside the repository workspace.');
    }

    return resolved;
  }
}
