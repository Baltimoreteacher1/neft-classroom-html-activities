import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

export function localConnectDatabase({ accountsOnly = false } = {}) {
  const sqlite = new DatabaseSync(":memory:");
  const directory = new URL("../../../migrations-connect/", import.meta.url);
  const migrations = readdirSync(directory)
    .filter((name) => /^\d{4}_.+\.sql$/.test(name))
    .sort();
  for (const migration of accountsOnly ? migrations.slice(0, 1) : migrations) {
    sqlite.exec(readFileSync(new URL(migration, directory), "utf8"));
  }
  const wrap = (sql, params = []) => ({
    bind: (...args) => wrap(sql, args),
    first: () => sqlite.prepare(sql).get(...params) ?? null,
    all: () => ({ results: sqlite.prepare(sql).all(...params) }),
    run: () => ({ meta: sqlite.prepare(sql).run(...params) }),
  });
  const db = {
    prepare: (sql) => wrap(sql),
    batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const results = statements.map((statement) => statement.run());
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
  return { sqlite, db };
}
