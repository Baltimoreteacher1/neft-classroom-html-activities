// In-memory stand-in for the WORKSPACE_DB binding, built from the real migrations.
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

export function localWorkspaceDatabase() {
  const sqlite = new DatabaseSync(":memory:");
  const directory = new URL("../../../tools/lp/workspace/migrations/", import.meta.url);
  for (const name of readdirSync(directory)
    .filter((n) => /^\d{4}_.+\.sql$/.test(n))
    .sort())
    sqlite.exec(readFileSync(new URL(name, directory), "utf8"));
  const wrap = (sql, params = []) => ({
    bind: (...args) => wrap(sql, args),
    first: async () => sqlite.prepare(sql).get(...params) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...params) }),
    run: async () => ({ meta: sqlite.prepare(sql).run(...params) }),
    runNow: () => ({ meta: sqlite.prepare(sql).run(...params) }),
  });
  return {
    sqlite,
    db: {
      prepare: (sql) => wrap(sql),
      // D1 runs a batch as one transaction with nothing in between, so this must not yield.
      async batch(statements) {
        sqlite.exec("BEGIN");
        try {
          const results = statements.map((statement) => statement.runNow());
          sqlite.exec("COMMIT");
          return results;
        } catch (error) {
          sqlite.exec("ROLLBACK");
          throw error;
        }
      },
    },
  };
}
