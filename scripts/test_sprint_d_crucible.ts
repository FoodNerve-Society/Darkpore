import assert from 'node:assert/strict';

type CrucibleActionsModule = typeof import('../lib/actions/crucible');
type DbClientModule = typeof import('../lib/db/client');

interface SyntheticUserSpec {
  key: 'admin' | 'member1' | 'member2' | 'member3' | 'gatekeeper4' | 'gatekeeper5';
  name: string;
  role: string;
  rank: number;
}

interface CreatedUser {
  id: string;
  firebaseUid: string;
  email: string;
  name: string;
  role: string;
  rank: number;
}

const RUN_TAG = `sprint-d-e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function configureLocalTestEnv(): void {
  const env = process.env as Record<string, string | undefined>;
  // Force local SQLite Prisma DB so tests never touch production Turso
  delete env.TURSO_DATABASE_URL;
  delete env.TURSO_AUTH_TOKEN;
  env.DATABASE_URL = 'file:./prisma/dev.db';
  // Enable development fallback UID auth in lib/actions/crucible.ts
  env.NODE_ENV = 'development';
  delete env.FIREBASE_PRIVATE_KEY;
}

async function run(): Promise<void> {
  configureLocalTestEnv();

  const dbMod: DbClientModule = await import('../lib/db/client');
  const crucible: CrucibleActionsModule = await import('../lib/actions/crucible');
  const { CRUCIBLE_QUESTIONS } = await import('../lib/meet/crucibleConstants');
  const { prisma } = dbMod;

  const userIds: string[] = [];
  const sparkIds: string[] = [];
  const cardIds: string[] = [];
  const subgroupIds: string[] = [];
  const pitchIds: string[] = [];
  const reviewIds: string[] = [];
  const campaignIds: string[] = [];

  const users = {} as Record<SyntheticUserSpec['key'], CreatedUser>;

  let mainError: unknown = null;

  try {
    console.log(`\n=== Sprint D Crucible E2E Verification (${RUN_TAG}) ===`);

    // --------------------------------------------------------
    // SETUP: Create synthetic test users
    // --------------------------------------------------------
    const specs: SyntheticUserSpec[] = [
      { key: 'admin', name: 'Sprint D Admin', role: 'admin', rank: 5 },
      { key: 'member1', name: 'Sprint D Member One', role: 'member', rank: 2 },
      { key: 'member2', name: 'Sprint D Member Two', role: 'member', rank: 2 },
      { key: 'member3', name: 'Sprint D Member Three', role: 'member', rank: 1 },
      { key: 'gatekeeper4', name: 'Sprint D Gatekeeper R4', role: 'member', rank: 4 },
      { key: 'gatekeeper5', name: 'Sprint D Gatekeeper R5', role: 'member', rank: 5 },
    ];

    for (const spec of specs) {
      const uid = `${RUN_TAG}-${spec.key}`;
      const email = `${uid}@test.foodnerve.local`;
      const created = await prisma.user.create({
        data: {
          firebaseUid: uid,
          email,
          name: spec.name,
          role: spec.role,
          rank: spec.rank,
          hasCompletedProfile: true,
        },
        select: {
          id: true,
          firebaseUid: true,
          email: true,
          name: true,
          role: true,
          rank: true,
        },
      });
      users[spec.key] = created;
      userIds.push(created.id);
    }
    console.log(`[PASS] Created ${userIds.length} synthetic users.`);

    // --------------------------------------------------------
    // TEST 1: Role guards (non-admin rejected on Admin actions)
    // --------------------------------------------------------
    console.log('\n--- 1. Testing Admin Role Guards ---');
    const nonAdminSparkRes = await crucible.createDailySparkAdmin(
      {
        questionText: 'Unauthorized Daily Spark attempt by regular member',
        category: 'Food Systems',
        subcategory: 'Testing',
      },
      null,
      users.member1.firebaseUid,
    );
    assert.equal(nonAdminSparkRes.ok, false, 'Non-admin must be rejected on createDailySparkAdmin');
    assert.match(nonAdminSparkRes.error || '', /Admin/i);

    const nonAdminPromoteRes = await crucible.promoteCardToSubgroupAdmin(
      'dummy-card-id',
      'initiative',
      null,
      users.member1.firebaseUid,
    );
    assert.equal(nonAdminPromoteRes.ok, false, 'Non-admin must be rejected on promoteCardToSubgroupAdmin');
    assert.match(nonAdminPromoteRes.error || '', /Admin/i);

    const nonAdminDirectRes = await crucible.createDirectSubgroupAdmin(
      {
        title: 'Unauthorized Book Subgroup',
        summary: 'Regular members cannot directly create Book Subgroups.',
        proposedTier: 'book',
      },
      null,
      users.member1.firebaseUid,
    );
    assert.equal(nonAdminDirectRes.ok, false, 'Non-admin must be rejected on createDirectSubgroupAdmin');
    assert.match(nonAdminDirectRes.error || '', /Admin/i);

    console.log('[PASS] Non-admin rejected on createDailySparkAdmin, promoteCardToSubgroupAdmin, and createDirectSubgroupAdmin.');

    // --------------------------------------------------------
    // TEST 2: Daily Spark -> Card -> Deduped Likes -> Auto-Spawn at 3 Likes
    // --------------------------------------------------------
    console.log('\n--- 2. Testing Daily Spark -> Card -> Deduped Likes -> Auto-Spawn Subgroup ---');
    const sparkRes = await crucible.createDailySparkAdmin(
      {
        questionText: `[${RUN_TAG}] What single post-harvest loss bottleneck hits small mills hardest every week?`,
        category: 'Food Systems',
        subcategory: 'Grain Milling',
        era: 'Now',
        scheduledDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      },
      null,
      users.admin.firebaseUid,
    );
    assert.equal(sparkRes.ok, true, `Admin createDailySparkAdmin failed: ${sparkRes.error}`);
    assert.ok(sparkRes.spark?.id, 'Expected created spark ID');
    const sparkId = sparkRes.spark.id;
    sparkIds.push(sparkId);

    const cardRes = await crucible.submitDailySparkCard(
      {
        dailySparkId: sparkId,
        headline: `[${RUN_TAG}] Shared Moisture Meters for Town Mills`,
        thesis: 'Town millers lose grain quality because moisture is guessed by hand instead of checked with shared meters.',
        evidenceNote: 'Three Ogun and Oyo mills logged 14% spoilage after wet-season storage.',
      },
      null,
      users.member1.firebaseUid,
    );
    assert.equal(cardRes.ok, true, `submitDailySparkCard failed: ${cardRes.error}`);
    assert.ok(cardRes.card?.id, 'Expected created card ID');
    assert.equal(cardRes.card.likes, 0);
    assert.equal(cardRes.card.hasSpawnedSubgroup, false);
    const cardId = cardRes.card.id;
    cardIds.push(cardId);

    // Also verify non-admin promote rejection on a real card ID
    const nonAdminPromoteRealRes = await crucible.promoteCardToSubgroupAdmin(
      cardId,
      'initiative',
      null,
      users.member2.firebaseUid,
    );
    assert.equal(nonAdminPromoteRealRes.ok, false, 'Non-admin must be rejected on promoting a real card');

    // Member 1 likes (1) -> unlikes (0) -> re-likes (1)
    const like1a = await crucible.toggleDailySparkCardLike(cardId, null, users.member1.firebaseUid);
    assert.equal(like1a.ok, true, `Like 1a failed: ${like1a.error}`);
    assert.equal(like1a.liked, true);
    assert.equal(like1a.likes, 1);
    assert.equal(like1a.spawnedSubgroupId, null);

    const unlike1 = await crucible.toggleDailySparkCardLike(cardId, null, users.member1.firebaseUid);
    assert.equal(unlike1.ok, true, `Unlike 1 failed: ${unlike1.error}`);
    assert.equal(unlike1.liked, false);
    assert.equal(unlike1.likes, 0);
    assert.equal(unlike1.spawnedSubgroupId, null);

    const like1b = await crucible.toggleDailySparkCardLike(cardId, null, users.member1.firebaseUid);
    assert.equal(like1b.ok, true, `Re-like 1b failed: ${like1b.error}`);
    assert.equal(like1b.liked, true);
    assert.equal(like1b.likes, 1);
    assert.equal(like1b.spawnedSubgroupId, null);

    // Member 2 likes (2, no subgroup yet)
    const like2 = await crucible.toggleDailySparkCardLike(cardId, null, users.member2.firebaseUid);
    assert.equal(like2.ok, true, `Like 2 failed: ${like2.error}`);
    assert.equal(like2.liked, true);
    assert.equal(like2.likes, 2);
    assert.equal(like2.spawnedSubgroupId, null);

    const cardAfterTwo = await prisma.communityCard.findUnique({
      where: { id: cardId },
      select: { likes: true, hasSpawnedSubgroup: true, initiative: { select: { id: true } } },
    });
    assert.equal(cardAfterTwo?.likes, 2);
    assert.equal(cardAfterTwo?.hasSpawnedSubgroup, false);
    assert.equal(cardAfterTwo?.initiative, null);

    // Member 3 likes (3 -> auto-spawns Subgroup with 25 questions)
    const like3 = await crucible.toggleDailySparkCardLike(cardId, null, users.member3.firebaseUid);
    assert.equal(like3.ok, true, `Like 3 failed: ${like3.error}`);
    assert.equal(like3.liked, true);
    assert.equal(like3.likes, 3);
    assert.ok(like3.spawnedSubgroupId, 'Expected Subgroup to auto-spawn at 3 likes');
    const autoSpawnedSubgroupId = like3.spawnedSubgroupId;
    subgroupIds.push(autoSpawnedSubgroupId);

    const cardAfterThree = await prisma.communityCard.findUnique({
      where: { id: cardId },
      select: { likes: true, hasSpawnedSubgroup: true },
    });
    assert.equal(cardAfterThree?.likes, 3);
    assert.equal(cardAfterThree?.hasSpawnedSubgroup, true);

    const spawnedSubgroup = await prisma.subgroupInitiative.findUnique({
      where: { id: autoSpawnedSubgroupId },
      include: {
        questions: { orderBy: { orderIndex: 'asc' } },
        participants: { where: { status: 'active' } },
      },
    });
    assert.ok(spawnedSubgroup, 'Expected spawned Subgroup in DB');
    assert.equal(spawnedSubgroup.sourceCardId, cardId);
    assert.equal(spawnedSubgroup.status, 'ideation');
    assert.equal(spawnedSubgroup.questions.length, 25, 'Expected 25 ConsensusQuestion rows seeded');
    assert.equal(spawnedSubgroup.questions[0].orderIndex, 1);
    assert.equal(spawnedSubgroup.questions[24].orderIndex, 25);
    assert.equal(spawnedSubgroup.questions[0].questionText, CRUCIBLE_QUESTIONS[0].questionText);
    assert.equal(spawnedSubgroup.participants.length, 2, 'Expected card author + 3rd liker as initial participants');

    console.log(
      `[PASS] Daily Spark card reached 3 deduped likes (1->0->1->2->3) and auto-spawned Subgroup ${autoSpawnedSubgroupId} with 25 questions.`,
    );

    // --------------------------------------------------------
    // TEST 3: Admin-only Direct Book Subgroup Creation
    // --------------------------------------------------------
    console.log('\n--- 3. Testing Admin-Only Direct Book Subgroup Creation ---');
    const directRes = await crucible.createDirectSubgroupAdmin(
      {
        title: `[${RUN_TAG}] The Cold-Chain Field Handbook`,
        summary: 'A practical primary-source book documenting real cold-chain fixes built by local operators.',
        proposedTier: 'book',
      },
      null,
      users.admin.firebaseUid,
    );
    assert.equal(directRes.ok, true, `createDirectSubgroupAdmin failed: ${directRes.error}`);
    assert.ok(directRes.subgroupId, 'Expected direct Book Subgroup ID');
    const bookSubgroupId = directRes.subgroupId;
    subgroupIds.push(bookSubgroupId);

    const bookSubgroup = await prisma.subgroupInitiative.findUnique({
      where: { id: bookSubgroupId },
      include: {
        questions: { orderBy: { orderIndex: 'asc' } },
        participants: { where: { status: 'active' } },
      },
    });
    assert.ok(bookSubgroup, 'Expected direct Book Subgroup in DB');
    assert.equal(bookSubgroup.sourceCardId, null, 'Direct Subgroup must have sourceCardId === null');
    assert.equal(bookSubgroup.proposedTier, 'book', 'Direct Subgroup must have proposedTier === book');
    assert.equal(bookSubgroup.status, 'ideation');
    assert.equal(bookSubgroup.questions.length, 25, 'Direct Subgroup must seed 25 ConsensusQuestion rows');
    assert.equal(bookSubgroup.participants.length, 1, 'Admin should be seeded as 1st active participant');

    console.log(
      `[PASS] Admin created direct Book Subgroup ${bookSubgroupId} (sourceCardId=null, proposedTier=book, 25 questions).`,
    );

    // --------------------------------------------------------
    // TEST 4: 25-Question Crucible Simple-Majority Voting (> 50%)
    // --------------------------------------------------------
    console.log('\n--- 4. Testing 25-Question Crucible Simple-Majority Voting (> 50%) ---');
    // Admin is already active participant #1; Member 1 and Member 2 join -> 3 active participants
    const join1 = await crucible.joinOrLeaveSubgroup(bookSubgroupId, 'join', null, users.member1.firebaseUid);
    assert.equal(join1.ok, true, `Member 1 join failed: ${join1.error}`);
    assert.equal(join1.isParticipant, true);
    assert.equal(join1.activeParticipantCount, 2);

    const join2 = await crucible.joinOrLeaveSubgroup(bookSubgroupId, 'join', null, users.member2.firebaseUid);
    assert.equal(join2.ok, true, `Member 2 join failed: ${join2.error}`);
    assert.equal(join2.isParticipant, true);
    assert.equal(join2.activeParticipantCount, 3);

    const q1 = bookSubgroup.questions[0];
    // Participant 1 proposes answer -> auto-votes agree -> 1/3 = 33%, still 'active'
    const q1Propose = await crucible.proposeConsensusAnswer(
      q1.id,
      'Smallholder aggregators and market traders lose perishable stock every morning without cold storage.',
      null,
      users.member1.firebaseUid,
    );
    assert.equal(q1Propose.ok, true, `Q1 propose failed: ${q1Propose.error}`);
    assert.equal(q1Propose.agreeCount, 1);
    assert.equal(q1Propose.activeParticipantCount, 3);
    assert.equal(q1Propose.questionStatus, 'active', '1/3 agree (33%) must stay active');

    // Participant 2 votes 'agree' -> 2/3 = 67% > 50% -> immediately 'passed'
    const q1Vote2 = await crucible.castConsensusVote(
      q1.id,
      'agree',
      null,
      users.member2.firebaseUid,
    );
    assert.equal(q1Vote2.ok, true, `Q1 vote 2 failed: ${q1Vote2.error}`);
    assert.equal(q1Vote2.agreeCount, 2);
    assert.equal(q1Vote2.activeParticipantCount, 3);
    assert.equal(q1Vote2.questionStatus, 'passed', '2/3 agree (67%) must pass immediately');
    assert.equal(q1Vote2.subgroupStatus, 'ideation', 'Subgroup stays ideation until all 25 pass');

    // Premature pitch submission must fail before all 25 questions pass
    const prematurePitch = await crucible.submitInitiativePitch(
      {
        initiativeId: bookSubgroupId,
        title: `[${RUN_TAG}] Premature Book Pitch`,
        summary: 'This pitch should be rejected because only 1 of 25 questions has passed.',
        proposedTier: 'book',
      },
      null,
      users.member1.firebaseUid,
    );
    assert.equal(prematurePitch.ok, false, 'Pitch submission must be rejected before 25/25 pass');

    // Pass all remaining 24 questions (Q2..Q25) with 2/3 simple majority
    for (let i = 1; i < bookSubgroup.questions.length; i++) {
      const q = bookSubgroup.questions[i];
      const prop = await crucible.proposeConsensusAnswer(
        q.id,
        `Verified consensus answer for Q${q.orderIndex}: field notes and operator checklist confirmed.`,
        null,
        users.member1.firebaseUid,
      );
      assert.equal(prop.ok, true, `Q${q.orderIndex} propose failed: ${prop.error}`);
      assert.equal(prop.questionStatus, 'active', `Q${q.orderIndex} must stay active at 1/3`);

      const vote = await crucible.castConsensusVote(
        q.id,
        'agree',
        null,
        users.member2.firebaseUid,
      );
      assert.equal(vote.ok, true, `Q${q.orderIndex} vote failed: ${vote.error}`);
      assert.equal(vote.questionStatus, 'passed', `Q${q.orderIndex} must pass at 2/3`);

      if (i === bookSubgroup.questions.length - 1) {
        assert.equal(
          vote.subgroupStatus,
          'consensus',
          'Subgroup status must transition to consensus once 25/25 questions pass',
        );
      }
    }

    const overviewAfter25 = await crucible.getMeetCrucibleOverview(null, users.member1.firebaseUid);
    assert.equal(overviewAfter25.ok, true, `Overview query failed: ${overviewAfter25.error}`);
    const bookSubgroupView = overviewAfter25.subgroups.find((s) => s.id === bookSubgroupId);
    assert.ok(bookSubgroupView, 'Expected Book Subgroup in getMeetCrucibleOverview');
    assert.equal(bookSubgroupView.status, 'consensus');
    assert.equal(bookSubgroupView.passedQuestionCount, 25);
    assert.equal(bookSubgroupView.totalQuestionCount, 25);

    // Submit final Book Pitch
    const pitchARes = await crucible.submitInitiativePitch(
      {
        initiativeId: bookSubgroupId,
        title: `[${RUN_TAG}] Cold-Chain Field Handbook`,
        summary: 'Complete primary-source book on solar cold-room operations, cost tables, and maintenance checklists.',
        proposedTier: 'book',
      },
      null,
      users.member1.firebaseUid,
    );
    assert.equal(pitchARes.ok, true, `submitInitiativePitch failed: ${pitchARes.error}`);
    assert.ok(pitchARes.pitchId, 'Expected pitchA ID');
    const pitchAId = pitchARes.pitchId;
    pitchIds.push(pitchAId);

    const bookSubgroupInReview = await prisma.subgroupInitiative.findUnique({
      where: { id: bookSubgroupId },
      include: { pitch: true },
    });
    assert.equal(bookSubgroupInReview?.status, 'review');
    assert.equal(bookSubgroupInReview?.pitch?.status, 'pending');
    assert.equal(bookSubgroupInReview?.pitch?.proposedTier, 'book');

    console.log(
      `[PASS] 25/25 simple-majority questions passed (1/3 active -> 2/3 passed), Subgroup reached consensus, and Pitch ${pitchAId} entered review.`,
    );

    // --------------------------------------------------------
    // TEST 5: Gatekeeper Review & Auto-Graduation into live Campaign
    // --------------------------------------------------------
    console.log('\n--- 5. Testing Gatekeeper Review & Auto-Graduation (Path A: 2x Rank 4-5, Path B: 1x Admin) ---');

    // Rank 2 regular member MUST be rejected on reviewInitiativePitch
    const nonGatekeeperReview = await crucible.reviewInitiativePitch(
      {
        pitchId: pitchAId,
        vote: 'approve',
        feedback: 'Rank 2 member trying to approve a pitch without Gatekeeper clearance.',
      },
      null,
      users.member2.firebaseUid,
    );
    assert.equal(nonGatekeeperReview.ok, false, 'Rank 2 member must be rejected on reviewInitiativePitch');
    assert.match(nonGatekeeperReview.error || '', /Rank 4-5|Admin/i);

    // Path A: Rank 4 Gatekeeper #1 approves -> NOT graduated yet
    const gk1Review = await crucible.reviewInitiativePitch(
      {
        pitchId: pitchAId,
        vote: 'approve',
        feedback: 'Strong primary evidence and clear 30-day milestone. Approved for Books lane.',
      },
      null,
      users.gatekeeper4.firebaseUid,
    );
    assert.equal(gk1Review.ok, true, `Gatekeeper R4 review failed: ${gk1Review.error}`);
    assert.ok(gk1Review.reviewId, 'Expected reviewId from Gatekeeper R4');
    assert.equal(gk1Review.graduated, false, '1 Rank 4 approval alone must not graduate pitch');
    assert.equal(gk1Review.campaignId, null);
    reviewIds.push(gk1Review.reviewId);

    // Path A: Rank 5 Gatekeeper #2 approves -> Graduates into live Book Campaign!
    const gk2Review = await crucible.reviewInitiativePitch(
      {
        pitchId: pitchAId,
        vote: 'approve',
        feedback: 'Solid safeguards and stewardship plan. Second approval to graduate this book.',
      },
      null,
      users.gatekeeper5.firebaseUid,
    );
    assert.equal(gk2Review.ok, true, `Gatekeeper R5 review failed: ${gk2Review.error}`);
    assert.ok(gk2Review.reviewId, 'Expected reviewId from Gatekeeper R5');
    assert.equal(gk2Review.graduated, true, '2 Rank 4-5 approvals must auto-graduate pitch');
    assert.ok(gk2Review.campaignId, 'Expected graduated Campaign ID (Path A)');
    assert.ok(gk2Review.campaignSlug, 'Expected graduated Campaign slug (Path A)');
    reviewIds.push(gk2Review.reviewId);
    campaignIds.push(gk2Review.campaignId);

    const campaignA = await prisma.campaign.findUnique({
      where: { id: gk2Review.campaignId },
    });
    assert.ok(campaignA, 'Expected live Campaign A in DB');
    assert.equal(campaignA.initiativeId, pitchAId);
    assert.equal(campaignA.tier, 'book');
    assert.equal(campaignA.slug, gk2Review.campaignSlug);
    assert.equal(campaignA.status, 'active_deployment');
    assert.equal(campaignA.originTag, 'Crucible Graduated');

    const subgroupAGraduated = await prisma.subgroupInitiative.findUnique({
      where: { id: bookSubgroupId },
      include: { pitch: true },
    });
    assert.equal(subgroupAGraduated?.status, 'graduated');
    assert.equal(subgroupAGraduated?.pitch?.status, 'approved');

    // Verify founder ratePitchReviewHelpful updates isHelpful and ratedAt
    const rateRes = await crucible.ratePitchReviewHelpful(
      gk1Review.reviewId,
      true,
      null,
      users.member1.firebaseUid,
    );
    assert.equal(rateRes.ok, true, `ratePitchReviewHelpful failed: ${rateRes.error}`);
    assert.equal(rateRes.isHelpful, true);

    const ratedReviewRow = await prisma.pitchReview.findUnique({
      where: { id: gk1Review.reviewId },
      select: { isHelpful: true, ratedAt: true },
    });
    assert.equal(ratedReviewRow?.isHelpful, true, 'Expected PitchReview.isHelpful === true');
    assert.ok(ratedReviewRow?.ratedAt instanceof Date, 'Expected PitchReview.ratedAt to be set');

    console.log(
      `[PASS] Path A verified: Rank 2 rejected; 2 Rank 4-5 approvals graduated Pitch A into Book Campaign ${campaignA.id} (slug=${campaignA.slug}); founder rated feedback helpful.`,
    );

    // Path B: 1 Admin approval on a second pitched Subgroup (using the auto-spawned Subgroup from Test 2)
    // Auto-spawned Subgroup has 2 active participants (member1 + member3):
    // 1/2 = 50% (NOT > 50%, stays active), 2/2 = 100% (> 50%, passes).
    for (const q of spawnedSubgroup.questions) {
      const prop = await crucible.proposeConsensusAnswer(
        q.id,
        `Mill moisture meter consensus answer for Q${q.orderIndex}: confirmed with local mill operators.`,
        null,
        users.member1.firebaseUid,
      );
      assert.equal(prop.ok, true, `Path B Q${q.orderIndex} propose failed: ${prop.error}`);
      assert.equal(prop.questionStatus, 'active', `Path B Q${q.orderIndex}: 1/2 (50%) must NOT pass strict majority`);

      const vote = await crucible.castConsensusVote(
        q.id,
        'agree',
        null,
        users.member3.firebaseUid,
      );
      assert.equal(vote.ok, true, `Path B Q${q.orderIndex} vote failed: ${vote.error}`);
      assert.equal(vote.questionStatus, 'passed', `Path B Q${q.orderIndex}: 2/2 must pass`);
    }

    const pitchBRes = await crucible.submitInitiativePitch(
      {
        initiativeId: autoSpawnedSubgroupId,
        title: `[${RUN_TAG}] Shared Moisture Meters Network`,
        summary: 'Community-shared grain moisture testing kits deployed across town milling hubs.',
        proposedTier: 'initiative',
      },
      null,
      users.member1.firebaseUid,
    );
    assert.equal(pitchBRes.ok, true, `Path B submitInitiativePitch failed: ${pitchBRes.error}`);
    assert.ok(pitchBRes.pitchId, 'Expected pitchB ID');
    const pitchBId = pitchBRes.pitchId;
    pitchIds.push(pitchBId);

    const adminReview = await crucible.reviewInitiativePitch(
      {
        pitchId: pitchBId,
        vote: 'approve',
        feedback: 'Admin fast-track approval: clear mill evidence and immediate community utility.',
      },
      null,
      users.admin.firebaseUid,
    );
    assert.equal(adminReview.ok, true, `Path B Admin review failed: ${adminReview.error}`);
    assert.ok(adminReview.reviewId, 'Expected reviewId from Admin');
    assert.equal(adminReview.graduated, true, '1 Admin approval must graduate pitch immediately');
    assert.ok(adminReview.campaignId, 'Expected graduated Campaign ID (Path B)');
    assert.ok(adminReview.campaignSlug, 'Expected graduated Campaign slug (Path B)');
    reviewIds.push(adminReview.reviewId);
    campaignIds.push(adminReview.campaignId);

    const campaignB = await prisma.campaign.findUnique({
      where: { id: adminReview.campaignId },
    });
    assert.ok(campaignB, 'Expected live Campaign B in DB');
    assert.equal(campaignB.initiativeId, pitchBId);
    assert.equal(campaignB.tier, 'initiative');
    assert.equal(campaignB.slug, adminReview.campaignSlug);
    assert.equal(campaignB.status, 'active_deployment');
    assert.notEqual(campaignB.slug, campaignA.slug, 'Campaign slugs must be unique');

    const subgroupBGraduated = await prisma.subgroupInitiative.findUnique({
      where: { id: autoSpawnedSubgroupId },
      include: { pitch: true },
    });
    assert.equal(subgroupBGraduated?.status, 'graduated');
    assert.equal(subgroupBGraduated?.pitch?.status, 'approved');

    console.log(
      `[PASS] Path B verified: 1 Admin approval immediately graduated Pitch B into Initiative Campaign ${campaignB.id} (slug=${campaignB.slug}).`,
    );
  } catch (err: unknown) {
    mainError = err;
  } finally {
    // --------------------------------------------------------
    // TEST 6: Self-cleaning teardown & zero-leftover assertions
    // --------------------------------------------------------
    console.log('\n--- 6. Running Self-Cleaning Teardown ---');
    let cleanupError: unknown = null;
    try {
      await prisma.campaign.deleteMany({
        where: {
          OR: [
            ...(campaignIds.length > 0 ? [{ id: { in: campaignIds } }] : []),
            ...(pitchIds.length > 0 ? [{ initiativeId: { in: pitchIds } }] : []),
            ...(userIds.length > 0 ? [{ organizerId: { in: userIds } }] : []),
          ],
        },
      });

      await prisma.pitchReview.deleteMany({
        where: {
          OR: [
            ...(reviewIds.length > 0 ? [{ id: { in: reviewIds } }] : []),
            ...(pitchIds.length > 0 ? [{ pitchId: { in: pitchIds } }] : []),
            ...(userIds.length > 0 ? [{ reviewerId: { in: userIds } }] : []),
          ],
        },
      });

      await prisma.initiativePitch.deleteMany({
        where: {
          OR: [
            ...(pitchIds.length > 0 ? [{ id: { in: pitchIds } }] : []),
            ...(subgroupIds.length > 0 ? [{ initiativeId: { in: subgroupIds } }] : []),
          ],
        },
      });

      await prisma.subgroupInitiative.deleteMany({
        where: {
          OR: [
            ...(subgroupIds.length > 0 ? [{ id: { in: subgroupIds } }] : []),
            ...(cardIds.length > 0 ? [{ sourceCardId: { in: cardIds } }] : []),
            ...(userIds.length > 0 ? [{ createdById: { in: userIds } }] : []),
          ],
        },
      });

      await prisma.communityCard.deleteMany({
        where: {
          OR: [
            ...(cardIds.length > 0 ? [{ id: { in: cardIds } }] : []),
            ...(userIds.length > 0 ? [{ authorId: { in: userIds } }] : []),
          ],
        },
      });

      if (sparkIds.length > 0) {
        await prisma.dailySparkQuestion.deleteMany({
          where: { id: { in: sparkIds } },
        });
      }

      if (userIds.length > 0) {
        await prisma.user.deleteMany({
          where: { id: { in: userIds } },
        });
      }

      // Assert zero leftover synthetic rows
      const [
        leftoverCampaigns,
        leftoverReviews,
        leftoverPitches,
        leftoverSubgroups,
        leftoverCards,
        leftoverSparks,
        leftoverUsers,
      ] = await Promise.all([
        prisma.campaign.count({
          where: {
            OR: [
              ...(campaignIds.length > 0 ? [{ id: { in: campaignIds } }] : []),
              ...(userIds.length > 0 ? [{ organizerId: { in: userIds } }] : []),
            ],
          },
        }),
        prisma.pitchReview.count({
          where: {
            OR: [
              ...(reviewIds.length > 0 ? [{ id: { in: reviewIds } }] : []),
              ...(userIds.length > 0 ? [{ reviewerId: { in: userIds } }] : []),
            ],
          },
        }),
        prisma.initiativePitch.count({
          where: {
            OR: [
              ...(pitchIds.length > 0 ? [{ id: { in: pitchIds } }] : []),
              ...(subgroupIds.length > 0 ? [{ initiativeId: { in: subgroupIds } }] : []),
            ],
          },
        }),
        prisma.subgroupInitiative.count({
          where: {
            OR: [
              ...(subgroupIds.length > 0 ? [{ id: { in: subgroupIds } }] : []),
              ...(userIds.length > 0 ? [{ createdById: { in: userIds } }] : []),
            ],
          },
        }),
        prisma.communityCard.count({
          where: {
            OR: [
              ...(cardIds.length > 0 ? [{ id: { in: cardIds } }] : []),
              ...(userIds.length > 0 ? [{ authorId: { in: userIds } }] : []),
            ],
          },
        }),
        sparkIds.length > 0
          ? prisma.dailySparkQuestion.count({ where: { id: { in: sparkIds } } })
          : Promise.resolve(0),
        userIds.length > 0
          ? prisma.user.count({ where: { id: { in: userIds } } })
          : Promise.resolve(0),
      ]);

      assert.equal(leftoverCampaigns, 0, `Leftover synthetic Campaigns: ${leftoverCampaigns}`);
      assert.equal(leftoverReviews, 0, `Leftover synthetic PitchReviews: ${leftoverReviews}`);
      assert.equal(leftoverPitches, 0, `Leftover synthetic InitiativePitches: ${leftoverPitches}`);
      assert.equal(leftoverSubgroups, 0, `Leftover synthetic SubgroupInitiatives: ${leftoverSubgroups}`);
      assert.equal(leftoverCards, 0, `Leftover synthetic CommunityCards: ${leftoverCards}`);
      assert.equal(leftoverSparks, 0, `Leftover synthetic DailySparkQuestions: ${leftoverSparks}`);
      assert.equal(leftoverUsers, 0, `Leftover synthetic Users: ${leftoverUsers}`);

      console.log(
        '[PASS] Cleanup verified: 0 leftover synthetic Campaigns, PitchReviews, InitiativePitches, SubgroupInitiatives, CommunityCards, DailySparkQuestions, or Users.',
      );
    } catch (err: unknown) {
      cleanupError = err;
    } finally {
      await prisma.$disconnect();
    }

    if (cleanupError && !mainError) {
      throw cleanupError;
    }
    if (cleanupError && mainError) {
      console.error('[CLEANUP ERROR]:', cleanupError);
    }
  }

  if (mainError) {
    throw mainError;
  }

  console.log('\n=== ALL SPRINT D CRUCIBLE E2E TESTS PASSED ===\n');
}

run().catch((error: unknown) => {
  console.error('\n[SPRINT D TEST FAILURE]:', error);
  process.exit(1);
});
