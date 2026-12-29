import * as React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  confirmUrl?: string
  firstName?: string
}

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif', color: '#172864' }
const container = { padding: '28px', maxWidth: '560px' }
const h1 = { fontSize: '22px', margin: '0 0 12px', color: '#172864' }
const p = { fontSize: '15px', lineHeight: '22px', color: '#2C365B', margin: '0 0 16px' }
const btn = { backgroundColor: '#05CFAB', color: '#172864', padding: '12px 20px', borderRadius: '8px', fontWeight: 700, textDecoration: 'none' }
const small = { fontSize: '12px', color: '#6b7280', marginTop: '24px' }

const Email = ({ confirmUrl = 'https://gemiq.globaledgemarkets.com/dashboard', firstName }: Props) => (
  <Html>
    <Head />
    <Preview>Confirm your email to see your GEM.IQ score</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Confirm your email</Heading>
        <Text style={p}>{firstName ? `Hi ${firstName}, one` : 'One'} quick step before your free GEM.IQ assessment: confirm this is your email address.</Text>
        <Button href={confirmUrl} style={btn}>Confirm my email</Button>
        <Text style={small}>No card is needed. If you didn't create a GEM.IQ account, you can ignore this email.</Text>
      </Container>
    </Body>
  </Html>
)

export const template: TemplateEntry = {
  component: Email,
  subject: 'Confirm your email to see your GEM.IQ score',
  displayName: 'Confirm email (free assessment)',
  previewData: { confirmUrl: 'https://gemiq.globaledgemarkets.com/confirm-email?token=example', firstName: 'Alex' },
}
