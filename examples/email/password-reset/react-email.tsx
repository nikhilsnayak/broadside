import {
  Body,
  Button,
  CodeInline,
  Container,
  Font,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
} from 'react-email';

import { Footer } from '../shared/footer/react-email.tsx';
import type { PasswordResetProps } from '../shared/schemas.ts';
import { code, styles } from '../shared/styles.ts';

export function PasswordReset(props: typeof PasswordResetProps.Type) {
  return (
    <Html>
      <Head>
        <Font
          fontFamily="Inter"
          fallbackFontFamily={['Helvetica', 'Arial', 'sans-serif']}
          webFont={{ url: 'https://example.com/fonts/inter.woff2', format: 'woff2' }}
        />
      </Head>
      <Preview>Reset your Acme password</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.heading}>Reset your password</Heading>
          <Text style={styles.text}>
            {`Hi ${props.name}, someone asked to reset the password for your Acme account. Enter this code, or use the button below. It expires in 15 minutes.`}
          </Text>
          <Text style={styles.text}>
            <CodeInline style={code}>{props.code}</CodeInline>
          </Text>
          <Button style={styles.button} href="https://example.com/reset">
            Choose a new password
          </Button>
          <Text style={styles.text}>
            If you didn&apos;t ask for this, ignore this email or{' '}
            <Link href="https://example.com/support" style={styles.link}>
              tell us
            </Link>
            .
          </Text>
          <Footer reason="You get this because someone asked to reset your password." />
        </Container>
      </Body>
    </Html>
  );
}
