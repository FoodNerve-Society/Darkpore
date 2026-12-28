-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_BookStorySlot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "campaignId" TEXT NOT NULL,
    "chapterNumber" INTEGER NOT NULL,
    "slotKind" TEXT NOT NULL,
    "slotIndex" INTEGER NOT NULL,
    "assignedUserId" TEXT,
    "claimedByUserId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'empty',
    "adminReviewNote" TEXT,
    "subjectFullName" TEXT NOT NULL DEFAULT '',
    "subjectRoleOrHeadline" TEXT NOT NULL DEFAULT '',
    "isCurrentMinor" BOOLEAN NOT NULL DEFAULT false,
    "turningPointAge" INTEGER,
    "continent" TEXT NOT NULL DEFAULT '',
    "country" TEXT NOT NULL DEFAULT '',
    "killSwitchPassed" BOOLEAN NOT NULL DEFAULT false,
    "vettingNotes" TEXT,
    "contactEmail" TEXT NOT NULL DEFAULT '',
    "contactWhatsapp" TEXT NOT NULL DEFAULT '',
    "contactSocialUrl" TEXT NOT NULL DEFAULT '',
    "warmIntroNotes" TEXT,
    "publicFactsJson" TEXT NOT NULL DEFAULT '[]',
    "missingQuestionsJson" TEXT NOT NULL DEFAULT '[]',
    "publicPhotoUrl" TEXT,
    "publicResearchSummary" TEXT NOT NULL DEFAULT '',
    "isPublicOnBook" BOOLEAN NOT NULL DEFAULT false,
    "lastEditedByUserId" TEXT,
    "guestToken" TEXT,
    "editorialWelcomeNote" TEXT,
    "guestLinkUnlockedAt" DATETIME,
    "guestInviteEmailSentAt" DATETIME,
    "guestInviteWaSentAt" DATETIME,
    "guestFirstOpenedAt" DATETIME,
    "guestSavedAt" DATETIME,
    "guestSubmittedAt" DATETIME,
    "factChecksJson" TEXT NOT NULL DEFAULT '{}',
    "writtenAnswersJson" TEXT NOT NULL DEFAULT '{}',
    "mediaResponsesJson" TEXT NOT NULL DEFAULT '[]',
    "callPreferenceChannel" TEXT NOT NULL DEFAULT '',
    "callPreferredWindow" TEXT NOT NULL DEFAULT '',
    "callTimezone" TEXT NOT NULL DEFAULT 'Africa/Lagos',
    "callBookedAt" DATETIME,
    "consentVersion" TEXT NOT NULL DEFAULT '2026-12-guest-v1',
    "consentTier" TEXT NOT NULL DEFAULT '',
    "consentSignedName" TEXT NOT NULL DEFAULT '',
    "consentSignedAt" DATETIME,
    "consentSignedIp" TEXT,
    "complimentaryCopyRequested" BOOLEAN NOT NULL DEFAULT false,
    "complimentaryCopyAddress" TEXT NOT NULL DEFAULT '',
    "peerReferralsJson" TEXT NOT NULL DEFAULT '[]',
    "guestSponsoredContributionId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BookStorySlot_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BookStorySlot_assignedUserId_fkey" FOREIGN KEY ("assignedUserId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_BookStorySlot" ("adminReviewNote", "assignedUserId", "callBookedAt", "callPreferenceChannel", "callPreferredWindow", "callTimezone", "campaignId", "chapterNumber", "claimedByUserId", "complimentaryCopyAddress", "complimentaryCopyRequested", "consentSignedAt", "consentSignedIp", "consentSignedName", "consentTier", "consentVersion", "contactEmail", "contactSocialUrl", "contactWhatsapp", "continent", "country", "createdAt", "editorialWelcomeNote", "factChecksJson", "guestFirstOpenedAt", "guestInviteEmailSentAt", "guestInviteWaSentAt", "guestLinkUnlockedAt", "guestSavedAt", "guestSponsoredContributionId", "guestSubmittedAt", "guestToken", "id", "isCurrentMinor", "isPublicOnBook", "killSwitchPassed", "lastEditedByUserId", "mediaResponsesJson", "missingQuestionsJson", "peerReferralsJson", "publicFactsJson", "publicPhotoUrl", "publicResearchSummary", "slotIndex", "slotKind", "status", "subjectFullName", "subjectRoleOrHeadline", "turningPointAge", "updatedAt", "vettingNotes", "warmIntroNotes", "writtenAnswersJson") SELECT "adminReviewNote", "assignedUserId", "callBookedAt", "callPreferenceChannel", "callPreferredWindow", "callTimezone", "campaignId", "chapterNumber", "claimedByUserId", "complimentaryCopyAddress", "complimentaryCopyRequested", "consentSignedAt", "consentSignedIp", "consentSignedName", "consentTier", "consentVersion", "contactEmail", "contactSocialUrl", "contactWhatsapp", "continent", "country", "createdAt", "editorialWelcomeNote", "factChecksJson", "guestFirstOpenedAt", "guestInviteEmailSentAt", "guestInviteWaSentAt", "guestLinkUnlockedAt", "guestSavedAt", "guestSponsoredContributionId", "guestSubmittedAt", "guestToken", "id", "isCurrentMinor", "isPublicOnBook", "killSwitchPassed", "lastEditedByUserId", "mediaResponsesJson", "missingQuestionsJson", "peerReferralsJson", "publicFactsJson", "publicPhotoUrl", "publicResearchSummary", "slotIndex", "slotKind", "status", "subjectFullName", "subjectRoleOrHeadline", "turningPointAge", "updatedAt", "vettingNotes", "warmIntroNotes", "writtenAnswersJson" FROM "BookStorySlot";
DROP TABLE "BookStorySlot";
ALTER TABLE "new_BookStorySlot" RENAME TO "BookStorySlot";
CREATE UNIQUE INDEX "BookStorySlot_guestToken_key" ON "BookStorySlot"("guestToken");
CREATE INDEX "BookStorySlot_campaignId_status_idx" ON "BookStorySlot"("campaignId", "status");
CREATE INDEX "BookStorySlot_assignedUserId_status_idx" ON "BookStorySlot"("assignedUserId", "status");
CREATE UNIQUE INDEX "BookStorySlot_campaignId_chapterNumber_slotKind_slotIndex_key" ON "BookStorySlot"("campaignId", "chapterNumber", "slotKind", "slotIndex");
CREATE TABLE "new_LearnContent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'article',
    "status" TEXT NOT NULL DEFAULT 'published',
    "bottleneckTags" TEXT NOT NULL DEFAULT '[]',
    "category" TEXT,
    "subcategory" TEXT,
    "timeframe" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "thumbnailUrl" TEXT,
    "authorId" TEXT,
    "authorName" TEXT,
    "authorAvatarUrl" TEXT,
    "collaborators" TEXT NOT NULL DEFAULT '[]',
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "costNP" INTEGER,
    "views" INTEGER NOT NULL DEFAULT 0,
    "likes" INTEGER NOT NULL DEFAULT 0,
    "targetDate" DATETIME,
    "contentScope" TEXT NOT NULL DEFAULT 'foodnerve_core',
    "campaignId" TEXT,
    "chapterNumber" INTEGER,
    "spinoffFormat" TEXT,
    "crossPostToCore" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "organizationId" TEXT,
    CONSTRAINT "LearnContent_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LearnContent_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_LearnContent" ("authorAvatarUrl", "authorId", "authorName", "bottleneckTags", "campaignId", "category", "chapterNumber", "collaborators", "contentScope", "costNP", "createdAt", "crossPostToCore", "description", "id", "isPaid", "isVerified", "likes", "organizationId", "slug", "spinoffFormat", "status", "subcategory", "targetDate", "thumbnailUrl", "timeframe", "title", "type", "updatedAt", "views") SELECT "authorAvatarUrl", "authorId", "authorName", "bottleneckTags", "campaignId", "category", "chapterNumber", "collaborators", "contentScope", "costNP", "createdAt", "crossPostToCore", "description", "id", "isPaid", "isVerified", "likes", "organizationId", "slug", "spinoffFormat", "status", "subcategory", "targetDate", "thumbnailUrl", "timeframe", "title", "type", "updatedAt", "views" FROM "LearnContent";
DROP TABLE "LearnContent";
ALTER TABLE "new_LearnContent" RENAME TO "LearnContent";
CREATE UNIQUE INDEX "LearnContent_slug_key" ON "LearnContent"("slug");
CREATE INDEX "LearnContent_authorId_status_idx" ON "LearnContent"("authorId", "status");
CREATE INDEX "LearnContent_organizationId_status_idx" ON "LearnContent"("organizationId", "status");
CREATE INDEX "LearnContent_type_status_idx" ON "LearnContent"("type", "status");
CREATE INDEX "LearnContent_targetDate_idx" ON "LearnContent"("targetDate");
CREATE INDEX "LearnContent_contentScope_status_idx" ON "LearnContent"("contentScope", "status");
CREATE INDEX "LearnContent_campaignId_status_chapterNumber_idx" ON "LearnContent"("campaignId", "status", "chapterNumber");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

