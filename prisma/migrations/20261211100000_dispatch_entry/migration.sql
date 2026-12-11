-- CreateTable
CREATE TABLE "dispatch_entry" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "product" TEXT NOT NULL,
    "ticket_id" UUID,
    "wbsn" TEXT,
    "vehicle_no" TEXT,
    "party" TEXT,
    "checked_name" TEXT,
    "day" DATE,
    "entered_by" UUID NOT NULL,
    "entered_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "dispatch_entry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "dispatch_entry_ticket_id_key" ON "dispatch_entry"("ticket_id");

-- CreateIndex
CREATE INDEX "dispatch_entry_entered_at_idx" ON "dispatch_entry"("entered_at");

-- CreateIndex
CREATE INDEX "dispatch_entry_day_idx" ON "dispatch_entry"("day");

-- AddForeignKey
ALTER TABLE "dispatch_entry" ADD CONSTRAINT "dispatch_entry_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "weigh_ticket"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_entry" ADD CONSTRAINT "dispatch_entry_entered_by_fkey" FOREIGN KEY ("entered_by") REFERENCES "person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

