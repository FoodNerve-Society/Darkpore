import { NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase/admin';
import { prisma } from '@/lib/db/client';

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const idToken = typeof body?.idToken === 'string' ? body.idToken : '';
    const mockUser = body?.mockUser;
    const inviteToken =
      typeof body?.inviteToken === 'string' ? body.inviteToken.trim() : '';

    if (!idToken) {
      return NextResponse.json({ error: 'Missing ID Token' }, { status: 400 });
    }

    let uid: string | undefined;
    let rawEmail: string | undefined;
    let name: string | undefined;
    let picture: string | undefined;
    let isPasswordProvider = false;

    try {
      const decodedToken = await adminAuth.verifyIdToken(idToken);
      uid = decodedToken.uid;
      rawEmail = decodedToken.email;
      name = decodedToken.name;
      picture = decodedToken.picture;
      isPasswordProvider =
        decodedToken.firebase?.sign_in_provider === 'password';
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg === 'DEV_MISSING_ADMIN_KEYS' && mockUser) {
        uid = mockUser.uid;
        rawEmail = mockUser.email;
        name = mockUser.name;
        picture = mockUser.picture;
      } else {
        throw e;
      }
    }

    if (!rawEmail || !uid) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const email = rawEmail.trim().toLowerCase();

    // Look up matching ContributorOnboarding by email or unredeemed inviteToken
    let onboarding = await prisma.contributorOnboarding.findUnique({
      where: { email },
    });

    if (!onboarding && inviteToken) {
      const tokenMatch = await prisma.contributorOnboarding.findUnique({
        where: { inviteToken },
      });
      if (tokenMatch && tokenMatch.userId === null) {
        onboarding = tokenMatch;
      }
    }

    // Also check if an active WriterApplication matches this email
    const writerApp = await prisma.writerApplication.findFirst({
      where: {
        email,
        status: { in: ['invited', 'on_site', 'retained'] },
      },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        whatsappPhone: true,
        schoolAgeProofUrl: true,
      },
    });

    // If onboarding references a writerApplicationId, pull it for blank fields
    const linkedWriterApp =
      !writerApp && onboarding?.writerApplicationId
        ? await prisma.writerApplication.findUnique({
            where: { id: onboarding.writerApplicationId },
            select: {
              id: true,
              fullName: true,
              whatsappPhone: true,
              schoolAgeProofUrl: true,
            },
          })
        : writerApp;

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { email: rawEmail.trim() }],
      },
    });

    const isContributorMatch = Boolean(onboarding || writerApp);
    const preferredFullName = (
      onboarding?.fullName ||
      linkedWriterApp?.fullName ||
      name ||
      ''
    ).trim();
    const { firstName: parsedFirst, lastName: parsedLast } =
      splitFullName(preferredFullName);

    let user;
    if (existingUser) {
      const updateData: Record<string, unknown> = {};
      if (isContributorMatch) {
        if (!existingUser.name && preferredFullName) {
          updateData.name = preferredFullName;
        }
        if (!existingUser.firstName && parsedFirst) {
          updateData.firstName = parsedFirst;
        }
        if (!existingUser.lastName && parsedLast) {
          updateData.lastName = parsedLast;
        }
        if (!existingUser.hasCompletedProfile) {
          updateData.hasCompletedProfile = true;
        }
        if (!existingUser.landingPage) {
          updateData.landingPage = 'profile';
        }
        if (!existingUser.tabOrder) {
          updateData.tabOrder = '["support","learn","meet","trade"]';
        }
        if (
          existingUser.role !== 'admin' &&
          existingUser.role !== 'super_admin' &&
          existingUser.role !== 'contributor'
        ) {
          updateData.role = 'contributor';
        }
      }

      user = await prisma.user.update({
        where: { id: existingUser.id },
        data: updateData,
        include: {
          organizationMembers: {
            include: {
              organization: true,
            },
          },
        },
      });
    } else {
      user = await prisma.user.create({
        data: {
          id: uid,
          firebaseUid: uid,
          email,
          name: preferredFullName,
          firstName: isContributorMatch ? parsedFirst || null : null,
          lastName: isContributorMatch ? parsedLast || null : null,
          avatarUrl: picture || null,
          role: isContributorMatch ? 'contributor' : 'member',
          hasCompletedProfile: isContributorMatch,
          landingPage: isContributorMatch ? 'profile' : null,
          tabOrder: isContributorMatch
            ? '["support","learn","meet","trade"]'
            : null,
          rank: 1,
          lifetimeNP: 100,
          spendableNP: 100,
        },
        include: {
          organizationMembers: {
            include: {
              organization: true,
            },
          },
        },
      });
    }

    // Link ContributorOnboarding record to this User and backfill from WriterApplication
    if (onboarding && (!onboarding.userId || onboarding.userId === user.id)) {
      const onboardingUpdates: Record<string, unknown> = {};
      if (!onboarding.userId) {
        onboardingUpdates.userId = user.id;
      }
      if (!onboarding.acceptedAt) {
        onboardingUpdates.acceptedAt = new Date();
      }
      if (onboarding.status === 'invited') {
        onboardingUpdates.status = 'in_progress';
      }
      if (!onboarding.writerApplicationId && linkedWriterApp?.id) {
        onboardingUpdates.writerApplicationId = linkedWriterApp.id;
      }
      if (!onboarding.fullName && linkedWriterApp?.fullName) {
        onboardingUpdates.fullName = linkedWriterApp.fullName;
      }
      if (!onboarding.whatsappPhone && linkedWriterApp?.whatsappPhone) {
        onboardingUpdates.whatsappPhone = linkedWriterApp.whatsappPhone;
      }
      if (!onboarding.schoolAgeProofUrl && linkedWriterApp?.schoolAgeProofUrl) {
        onboardingUpdates.schoolAgeProofUrl = linkedWriterApp.schoolAgeProofUrl;
      }

      if (Object.keys(onboardingUpdates).length > 0) {
        await prisma.contributorOnboarding.update({
          where: { id: onboarding.id },
          data: onboardingUpdates,
        });
      }
    }

    // Ensure platform admins always receive the platform-owner org in the payload
    const isPlatformAdmin =
      user.role === 'admin' ||
      user.role === 'super_admin' ||
      isPasswordProvider;
    const hasPlatformOwnerEntry = user.organizationMembers.some((m) =>
      Boolean(m.organization?.isPlatformOwner)
    );

    if (isPlatformAdmin && !hasPlatformOwnerEntry) {
      const platformOrg = await prisma.organization.findFirst({
        where: { isPlatformOwner: true },
      });
      if (platformOrg) {
        return NextResponse.json({
          user: {
            ...user,
            organizationMembers: [
              ...user.organizationMembers,
              {
                id: `virtual-platform-owner-${platformOrg.id}`,
                userId: user.id,
                organizationId: platformOrg.id,
                role: 'admin',
                department: 'Leadership',
                joinedAt: user.joinedAt,
                organization: platformOrg,
              },
            ],
          },
        });
      }
    }

    return NextResponse.json({ user });
  } catch (error: unknown) {
    console.error('Auth sync error:', error);
    const message = error instanceof Error ? error.message : 'Auth sync failed';
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
