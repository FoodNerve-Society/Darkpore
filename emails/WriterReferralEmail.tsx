import {
  Body,
  Button,
  Container,
  Font,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components';
import * as React from 'react';

export interface WriterReferralEmailProps {
  friendName: string;
  referrerName: string;
}

export const WriterReferralEmail = ({
  friendName,
  referrerName,
}: WriterReferralEmailProps) => {
  const safeFriend = friendName?.trim() || 'there';
  const safeReferrer = referrerName?.trim() || 'A friend';

  return (
    <Html>
      <Head>
        <Font
          fontFamily="Outfit"
          fallbackFontFamily="Helvetica"
          webFont={{
            url: 'https://fonts.gstatic.com/s/outfit/v11/QGYyz_MVcBeNP4NJtEtq.woff2',
            format: 'woff2',
          }}
          fontWeight={400}
          fontStyle="normal"
        />
      </Head>
      <Preview>
        {safeReferrer} thinks you should apply for the paid FoodNerve × Darkpore Ikorodu Writers Residency (₦25,000/week).
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={badgeRow}>
            <Text style={badge}>FOODNERVE × DARKPORE WRITERS RESIDENCY</Text>
          </Section>

          <Heading style={h1}>
            Get Paid ₦25,000/Week to Write in Ikorodu
          </Heading>

          <Text style={text}>Hi {safeFriend},</Text>

          <Text style={text}>
            <strong>{safeReferrer}</strong> just applied for the{' '}
            <strong>FoodNerve × Darkpore Editorial Residency</strong> and
            nominated you to apply too.
          </Text>

          <Section style={highlightBox}>
            <Text style={highlightTitle}>What Selected Writers Receive</Text>
            <Text style={highlightItem}>
              • <strong>₦25,000/week</strong> — paid weekly after weekly review &amp; deliverable verification
            </Text>
            <Text style={highlightItem}>
              • <strong>Rent-free shared apartment</strong> in Ikorodu (5 days/week on-site, flexible including weekends)
            </Text>
            <Text style={highlightItem}>
              • <strong>Starlink internet + 24/7 solar electricity</strong> so your writing never stalls
            </Text>
            <Text style={highlightItem}>
              • <strong>Rolling 1–4 weeks</strong> book-writing sprint (with named contributor credit)
            </Text>
            <Text style={highlightItemLast}>
              • <strong>Path to retained FoodNerve writer</strong> &amp; FoodNerve Society Campus Ambassador eligibility
            </Text>
          </Section>

          <Text style={text}>
            If you are a university student or recent graduate who writes with
            real voice and lived observation, the application takes under 10
            minutes.
          </Text>

          <Section style={ctaWrapper}>
            <Button style={ctaButton} href="https://foodnerve.com/writers">
              Apply for the Residency →
            </Button>
          </Section>

          <Text style={smallNote}>
            Or open directly:{' '}
            <Link href="https://foodnerve.com/writers" style={link}>
              https://foodnerve.com/writers
            </Link>
          </Text>

          <Hr style={divider} />

          <Text style={footer}>
            — The FoodNerve × Darkpore Media Africa Editorial Team
          </Text>
        </Container>
      </Body>
    </Html>
  );
};

export default WriterReferralEmail;

const main = {
  backgroundColor: '#050505',
  fontFamily:
    'Outfit, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Ubuntu, sans-serif',
  padding: '24px 12px',
};

const container = {
  backgroundColor: '#0F172A',
  border: '1.5px solid rgba(16, 185, 129, 0.28)',
  borderRadius: '16px',
  margin: '24px auto',
  padding: '36px 32px',
  maxWidth: '540px',
};

const badgeRow = {
  marginBottom: '16px',
};

const badge = {
  display: 'inline-block',
  backgroundColor: 'rgba(5, 150, 105, 0.18)',
  border: '1px solid rgba(16, 185, 129, 0.4)',
  borderRadius: '999px',
  color: '#34D399',
  fontSize: '11px',
  fontWeight: '700',
  letterSpacing: '1.4px',
  margin: '0',
  padding: '6px 12px',
};

const h1 = {
  color: '#FFFFFF',
  fontSize: '24px',
  fontWeight: '800',
  lineHeight: '32px',
  margin: '0 0 22px',
  padding: '0',
};

const text = {
  color: '#E2E8F0',
  fontSize: '15px',
  lineHeight: '25px',
  margin: '0 0 16px',
};

const highlightBox = {
  backgroundColor: 'rgba(5, 150, 105, 0.12)',
  border: '1.5px solid rgba(5, 150, 105, 0.45)',
  borderRadius: '12px',
  margin: '20px 0 24px',
  padding: '18px 20px',
};

const highlightTitle = {
  color: '#6EE7B7',
  fontSize: '13px',
  fontWeight: '700',
  letterSpacing: '0.8px',
  margin: '0 0 12px',
  textTransform: 'uppercase' as const,
};

const highlightItem = {
  color: '#F1F5F9',
  fontSize: '14px',
  lineHeight: '22px',
  margin: '0 0 8px',
};

const highlightItemLast = {
  color: '#F1F5F9',
  fontSize: '14px',
  lineHeight: '22px',
  margin: '0',
};

const ctaWrapper = {
  margin: '26px 0 18px',
  textAlign: 'center' as const,
};

const ctaButton = {
  backgroundColor: '#059669',
  borderRadius: '10px',
  color: '#FFFFFF',
  display: 'inline-block',
  fontSize: '15px',
  fontWeight: '700',
  padding: '14px 28px',
  textDecoration: 'none',
};

const smallNote = {
  color: '#94A3B8',
  fontSize: '13px',
  lineHeight: '20px',
  margin: '0 0 20px',
  textAlign: 'center' as const,
};

const link = {
  color: '#34D399',
  textDecoration: 'underline',
};

const divider = {
  borderColor: 'rgba(148, 163, 184, 0.2)',
  margin: '20px 0',
};

const footer = {
  color: '#94A3B8',
  fontSize: '14px',
  fontWeight: '600',
  margin: '0',
};
