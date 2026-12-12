-- CreateTable
CREATE TABLE "receipt_entry" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "wbsn" TEXT,
    "vehicle_no" TEXT,
    "material" TEXT,
    "net_kg" INTEGER,
    "collected_area" TEXT,
    "party" TEXT,
    "checked_name" TEXT,
    "day" DATE,
    "entered_by" UUID NOT NULL,
    "entered_at" TIMESTAMPTZ(6) NOT NULL,
    "added_at" TIMESTAMPTZ(6),

    CONSTRAINT "receipt_entry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "receipt_entry_entered_at_idx" ON "receipt_entry"("entered_at");

-- CreateIndex
CREATE INDEX "receipt_entry_day_idx" ON "receipt_entry"("day");

-- AddForeignKey
ALTER TABLE "receipt_entry" ADD CONSTRAINT "receipt_entry_entered_by_fkey" FOREIGN KEY ("entered_by") REFERENCES "person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

