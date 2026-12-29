import * as React from 'react'
import { Body, Button, Container, Head, Heading, Hr, Html, Img, Link, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import { BRAND, styles } from './_brand'

interface Props {
  confirmUrl?: string
  /** Sign-in page where "Send a new link" is offered. */
  newLinkUrl?: string
  firstName?: string
}

const Email = ({
  confirmUrl = `${BRAND.siteUrl}/dashboard`,
  newLinkUrl = `${BRAND.siteUrl}/auth?mode=signin&free=1`,
  firstName,
}: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Confirm your email to see your GEM.IQ score</Preview>
    <Body style={styles.main}>
      <Container style={styles.container}>
        <Section style={styles.header}>
          <Img src={BRAND.logoUrl} alt="GEM.IQ" style={styles.logo} />
        </Section>
        <Section style={styles.card}>
          <div style={styles.mintAccent} />
          <Heading style={styles.h1}>Confirm your email</Heading>
          <Text style={styles.text}>
            {firstName ? `Hi ${firstName}, one` : 'One'} quick step before your free GEM.IQ score: confirm this is your email address. No card is needed.
          </Text>
          <Button style={styles.button} href={confirmUrl}>
            Confirm my email
          </Button>
          <Hr style={styles.divider} />
          <Text style={{ ...styles.text, fontSize: '13px', margin: 0 }}>
            The link works for 7 days.{' '}
            <Link href={newLinkUrl} style={styles.link}>Send a new link</Link>{' '}
            if it has expired. Didn't create a GEM.IQ account? You can safely ignore this email.
          </Text>
        </Section>
        <Text style={styles.footer}>
          <span style={styles.footerStrong}>GEM.IQ</span> · Global Edge Markets
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template: TemplateEntry = {
  component: Email,
  subject: 'Confirm your email to see your GEM.IQ score',
  displayName: 'Confirm email (free assessment)',
  previewData: {
    confirmUrl: `${BRAND.siteUrl}/confirm-email?token=example`,
    newLinkUrl: `${BRAND.siteUrl}/auth?mode=signin&free=1`,
    firstName: 'Alex',
  },
}
