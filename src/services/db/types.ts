// Lowest-common-denominator database interface so repository code can run
// against op-sqlite on native and a JS fallback (used in tests / web) without
// branching at every call site.

export interface QueryResult {
  rows: ReadonlyArray<Record<string, unknown>>;
  rowsAffected?: number;
}

export interface Transaction {
  execute(sql: string, params?: ReadonlyArray<unknown>): Promise<QueryResult>;
}

export interface Database {
  init(): Promise<void>;
  execute(sql: string, params?: ReadonlyArray<unknown>): Promise<QueryResult>;
  transaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}
