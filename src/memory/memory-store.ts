import Database from 'better-sqlite3';
import type { Memory } from './types.js';

export class MemoryStore {
  private readonly db: Database.Database;

  constructor(databasePath = './memory.db') {
    this.db = new Database(databasePath);

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS memories (
        id TEXT PRIMARY KEY,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);
  }

  add(content: string): Memory {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    const memory: Memory = {
      id,
      content,
      createdAt: now,
      updatedAt: now,
    };

    this.db
      .prepare(
        `
        INSERT INTO memories (
          id,
          content,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?)
      `
      )
      .run(memory.id, memory.content, memory.createdAt, memory.updatedAt);

    return memory;
  }

  getAll(): Memory[] {
    const rows = this.db
      .prepare(
        `
        SELECT
          id,
          content,
          created_at,
          updated_at
        FROM memories
        ORDER BY created_at DESC
      `
      )
      .all() as Array<{
      id: string;
      content: string;
      created_at: string;
      updated_at: string;
    }>;

    return rows.map(row => ({
      id: row.id,
      content: row.content,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  search(query: string): Memory[] {
    const rows = this.db
      .prepare(
        `
      SELECT
        id,
        content,
        created_at,
        updated_at
      FROM memories
      WHERE content LIKE ?
      ORDER BY created_at DESC
      LIMIT 10
    `
      )
      .all(`%${query}%`) as Array<{
      id: string;
      content: string;
      created_at: string;
      updated_at: string;
    }>;

    return rows.map(row => ({
      id: row.id,
      content: row.content,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }
}
