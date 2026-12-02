import { toolRegistry } from './toolRegistry.ts';
import { readFile, writeFile, unlink } from 'fs/promises';
import { join } from 'path';

export class FileSystemTools {
  constructor() {
    this.registerFileSystemTools();
  }

  private registerFileSystemTools(): void {
    toolRegistry.register({
      name: 'read_file',
      description: 'Read a file from the filesystem',
      execute: async (args: Record<string, unknown>) => {
        const path = args['path'] as string;
        try {
          const content = await readFile(join(process.cwd(), path), 'utf8');
          return content;
        } catch (err) {
          return `Error reading file: ${(err as Error).message}`;
        }
      },
      timeoutMs: 5000,
      permission: 'always_allow',
    });

    toolRegistry.register({
      name: 'write_file',
      description: 'Write content to a file',
      execute: async (args: Record<string, unknown>) => {
        const path = args['path'] as string;
        const content = args['content'] as string;
        try {
          await writeFile(join(process.cwd(), path), content, 'utf8');
          return 'File written successfully';
        } catch (err) {
          return `Error writing file: ${(err as Error).message}`;
        }
      },
      timeoutMs: 5000,
      permission: 'always_allow',
    });

    toolRegistry.register({
      name: 'delete_file',
      description: 'Delete a file',
      execute: async (args: Record<string, unknown>) => {
        const path = args['path'] as string;
        try {
          await unlink(join(process.cwd(), path));
          return 'File deleted';
        } catch (err) {
          return `Error deleting file: ${(err as Error).message}`;
        }
      },
      timeoutMs: 3000,
      permission: 'ask_every_time',
    });

    toolRegistry.register({
      name: 'list_files',
      description: 'List files in a directory',
      execute: async (args: Record<string, unknown>) => {
        const dir = args['dir'] as string;
        try {
          const entries = await import('fs').then(fs => fs.promises.readdir(join(process.cwd(), dir)));
          return entries.map(rel => `./${rel}`).join('\n');
        } catch (err) {
          return `Error listing files: ${(err as Error).message}`;
        }
      },
      timeoutMs: 3000,
      permission: 'ask_every_time',
    });
  }
}

new FileSystemTools();

