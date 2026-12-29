CREATE TABLE IF NOT EXISTS "DeadLetterJob" (
    "id" TEXT NOT NULL,
    "jobType" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "error" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "nextRetryAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastErrorAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeadLetterJob_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "DeadLetterJob_status_nextRetryAt_idx" ON "DeadLetterJob"("status", "nextRetryAt");
CREATE INDEX IF NOT EXISTS "DeadLetterJob_jobType_createdAt_idx" ON "DeadLetterJob"("jobType", "createdAt");
