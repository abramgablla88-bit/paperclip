import fs from "node:fs";
import { describe, expect, it } from "vitest";

// Regression guard for the routines-API performance fix.
//
// Active-run lookups in the recovery service (`hasActiveRunForIssueId`) filter
// heartbeat_runs on `context_snapshot->>'issueId' OR ->>'taskId'`. Without a
// b-tree expression index on each JSONB path, every lookup sequentially scans
// and de-TOASTs the whole heartbeat_runs table (measured ~4s/query), which
// starved the routines list/detail endpoints. Migration 0136 and the schema
// definition add both indexes; a BitmapOr needs both sides indexed.

const MIGRATION_FILE = "0136_routines_api_heartbeat_context_indexes.sql";

function readMigrationSql(): string {
  return fs.readFileSync(
    new URL(`./migrations/${MIGRATION_FILE}`, import.meta.url),
    "utf8",
  );
}

function readSchemaSource(): string {
  return fs.readFileSync(
    new URL("./schema/heartbeat_runs.ts", import.meta.url),
    "utf8",
  );
}

function readJournal(): { entries: Array<{ tag: string }> } {
  return JSON.parse(
    fs.readFileSync(
      new URL("./migrations/meta/_journal.json", import.meta.url),
      "utf8",
    ),
  );
}

describe("heartbeat_runs context_snapshot expression indexes", () => {
  it("migration 0136 creates both JSONB expression indexes", () => {
    const sql = readMigrationSql();

    expect(sql).toContain(
      `CREATE INDEX IF NOT EXISTS "heartbeat_runs_context_issue_id_idx" ON "heartbeat_runs" ((context_snapshot->>'issueId'))`,
    );
    expect(sql).toContain(
      `CREATE INDEX IF NOT EXISTS "heartbeat_runs_context_task_id_idx" ON "heartbeat_runs" ((context_snapshot->>'taskId'))`,
    );
  });

  it("migration 0136 is registered in the drizzle journal", () => {
    const tags = readJournal().entries.map((entry) => entry.tag);
    expect(tags).toContain("0136_routines_api_heartbeat_context_indexes");
  });

  it("schema defines both expression indexes on the issueId and taskId paths", () => {
    const schema = readSchemaSource();

    expect(schema).toContain(`index("heartbeat_runs_context_issue_id_idx")`);
    expect(schema).toContain(`index("heartbeat_runs_context_task_id_idx")`);
    expect(schema).toMatch(/->>'issueId'/);
    expect(schema).toMatch(/->>'taskId'/);
  });
});
