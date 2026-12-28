-- Turso / LibSQL migration: Book Members, Work Logs (with imageUrl), and Public Character Fields
-- Generated: 2026-12-26

-- 1. Campaign launchDate column
ALTER TABLE "Campaign" ADD COLUMN "launchDate" DATETIME;

-- 2. CampaignWorkLog table (includes imageUrl, no hours column)
CREATE TABLE IF NOT EXISTS "CampaignWorkLog" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "campaignId" TEXT NOT NULL,
  "userId" TEXT,
  "authorName" TEXT NOT NULL,
  "authorAvatarUrl" TEXT,
  "chapterNumber" INTEGER,
  "workType" TEXT NOT NULL,
  "publicSummary" TEXT NOT NULL,
  "imageUrl" TEXT,
  "privateNote" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CampaignWorkLog_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CampaignWorkLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "CampaignWorkLog_campaignId_createdAt_idx"
  ON "CampaignWorkLog" ("campaignId", "createdAt");

-- 3. CampaignMember table
CREATE TABLE IF NOT EXISTS "CampaignMember" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "campaignId" TEXT NOT NULL,
  "userId" TEXT,
  "group" TEXT NOT NULL,
  "fallbackName" TEXT,
  "fallbackAvatarUrl" TEXT,
  "fallbackBio" TEXT,
  "invitedEmail" TEXT,
  "writerApplicationId" TEXT,
  "role" TEXT NOT NULL,
  "scope" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "startedAt" DATETIME,
  "displayOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "CampaignMember_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CampaignMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CampaignMember_writerApplicationId_fkey" FOREIGN KEY ("writerApplicationId") REFERENCES "WriterApplication" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "CampaignMember_campaignId_userId_key"
  ON "CampaignMember" ("campaignId", "userId");

CREATE INDEX IF NOT EXISTS "CampaignMember_campaignId_group_displayOrder_idx"
  ON "CampaignMember" ("campaignId", "group", "displayOrder");

CREATE INDEX IF NOT EXISTS "CampaignMember_userId_idx"
  ON "CampaignMember" ("userId");

CREATE INDEX IF NOT EXISTS "CampaignMember_invitedEmail_idx"
  ON "CampaignMember" ("invitedEmail");

-- 4. BookStorySlot public character & research summary fields
ALTER TABLE "BookStorySlot" ADD COLUMN "publicPhotoUrl" TEXT;
ALTER TABLE "BookStorySlot" ADD COLUMN "publicResearchSummary" TEXT NOT NULL DEFAULT '';
ALTER TABLE "BookStorySlot" ADD COLUMN "isPublicOnBook" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "BookStorySlot" ADD COLUMN "lastEditedByUserId" TEXT;
