CREATE INDEX IF NOT EXISTS "heartbeat_runs_context_issue_id_idx" ON "heartbeat_runs" ((context_snapshot->>'issueId'));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "heartbeat_runs_context_task_id_idx" ON "heartbeat_runs" ((context_snapshot->>'taskId'));
