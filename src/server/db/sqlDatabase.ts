import type SQLiteDatabase from 'better-sqlite3';

export interface SqlQueryResult<Row> {
  rows: Row[];
  rowCount: number;
}

export interface SqlExecutor {
  query<Row = Record<string, unknown>>(
    sql: string,
    params?: readonly unknown[]
  ): Promise<SqlQueryResult<Row>>;
}

export interface AppDatabase extends SqlExecutor {
  transaction<Result>(work: (executor: SqlExecutor) => Promise<Result>): Promise<Result>;
  close(): void | Promise<void>;
}

export function adaptSqliteDatabase(database: SQLiteDatabase.Database): AppDatabase {
  const executor: SqlExecutor = {
    async query<Row>(sql: string, params: readonly unknown[] = []): Promise<SqlQueryResult<Row>> {
      const sqliteSql = sql.replace(/\s+FOR UPDATE\b/gi, '');
      const statement = database.prepare(sqliteSql);
      if (statement.reader) {
        const rows = statement.all(...params) as Row[];
        return { rows, rowCount: rows.length };
      }

      const result = statement.run(...params);
      return { rows: [], rowCount: result.changes };
    },
  };

  return {
    ...executor,
    async transaction<Result>(work: (tx: SqlExecutor) => Promise<Result>): Promise<Result> {
      database.exec('BEGIN IMMEDIATE');
      try {
        const result = await work(executor);
        database.exec('COMMIT');
        return result;
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => {
      database.close();
    },
  };
}
