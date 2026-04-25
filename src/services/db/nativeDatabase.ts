import { open, type DB, type Scalar } from '@op-engineering/op-sqlite';
import { Database, QueryResult, Transaction } from './types';
import { CURRENT_SCHEMA_VERSION, SCHEMA_MIGRATIONS } from './schema';

const DATABASE_NAME = 'legacyapp.db';

function toScalarParams(params: ReadonlyArray<unknown>): Scalar[] {
  return params as Scalar[];
}

class NativeDatabase implements Database {
  private db: DB | null = null;
  private initPromise: Promise<void> | null = null;

  async init(): Promise<void> {
    if (this.db) return;
    if (this.initPromise) return this.initPromise;
    this.initPromise = this.doInit();
    try {
      await this.initPromise;
    } finally {
      this.initPromise = null;
    }
  }

  private async doInit(): Promise<void> {
    this.db = open({ name: DATABASE_NAME });
    await this.runMigrations();
  }

  private requireDb(): DB {
    if (!this.db) throw new Error('Database not initialized. Call init() first.');
    return this.db;
  }

  async execute(sql: string, params: ReadonlyArray<unknown> = []): Promise<QueryResult> {
    const db = this.requireDb();
    const res = await db.execute(sql, toScalarParams(params));
    return { rows: res.rows ?? [] };
  }

  async transaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    const db = this.requireDb();
    let result!: T;
    let captured: unknown;
    let didCapture = false;
    await db.transaction(async tx => {
      const wrapped: Transaction = {
        execute: async (sql, params = []) => {
          const r = await tx.execute(sql, toScalarParams(params));
          return { rows: r.rows ?? [] };
        },
      };
      try {
        result = await fn(wrapped);
      } catch (err) {
        captured = err;
        didCapture = true;
        // Re-throw inside the txn callback so op-sqlite rolls back.
        throw err;
      }
    });
    if (didCapture) throw captured;
    return result;
  }

  async close(): Promise<void> {
    // op-sqlite v15 manages connections internally; explicit close is rarely
    // needed in app lifecycle and the type for `close` varies by version.
    // We drop the reference so a subsequent init() reopens cleanly.
    this.db = null;
  }

  private async runMigrations(): Promise<void> {
    const db = this.requireDb();

    const existing = await db.execute(
      "select name from sqlite_master where type='table' and name='schema_meta'",
    );
    let appliedVersion = 0;
    if ((existing.rows?.length ?? 0) > 0) {
      const row = await db.execute(
        "select value from schema_meta where key='schema_version'",
      );
      const v = row.rows?.[0]?.value as string | undefined;
      appliedVersion = v ? parseInt(v, 10) : 0;
    }

    if (appliedVersion >= CURRENT_SCHEMA_VERSION) return;

    for (const migration of SCHEMA_MIGRATIONS) {
      if (migration.version <= appliedVersion) continue;
      await db.transaction(async tx => {
        // op-sqlite's execute expects a single statement per call. Migrations
        // are intentionally simple — no semicolons inside string literals.
        for (const stmt of migration.sql.split(';')) {
          const trimmed = stmt.trim();
          if (trimmed) await tx.execute(trimmed);
        }
        await tx.execute(
          "insert or replace into schema_meta (key, value) values ('schema_version', ?)",
          [String(migration.version)],
        );
      });
    }
  }
}

export const nativeDatabase: Database = new NativeDatabase();
