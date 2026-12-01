-- CreateTable
CREATE TABLE "reads" (
    "id" UUID NOT NULL,
    "news_id" UUID NOT NULL,
    "user_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reads_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reads_news_id_idx" ON "reads"("news_id");

-- CreateIndex
CREATE INDEX "reads_created_at_idx" ON "reads"("created_at");

-- AddForeignKey
ALTER TABLE "reads" ADD CONSTRAINT "reads_news_id_fkey" FOREIGN KEY ("news_id") REFERENCES "news"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reads" ADD CONSTRAINT "reads_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
