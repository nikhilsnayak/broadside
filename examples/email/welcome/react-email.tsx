import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from 'react-email';

import { Footer } from '../shared/footer/react-email.tsx';
import type { WelcomeProps } from '../shared/schemas.ts';
import { styles } from '../shared/styles.ts';

export function Welcome({ name }: typeof WelcomeProps.Type) {
  return (
    <Html>
      <Head />
      <Preview>{`Welcome to Acme, ${name}`}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Img src="https://example.com/logo.png" width="48" height="48" alt="Acme" />
          <Heading style={styles.heading}>{`Welcome, ${name}`}</Heading>
          <Text style={styles.text}>
            Thanks for signing up. Your workspace is ready, and your first project is waiting for
            you.
          </Text>
          <Section style={styles.actions}>
            <Button style={styles.button} href="https://example.com/start">
              Open your workspace
            </Button>
          </Section>
          <Text style={styles.text}>
            Need a hand? Reply to this email or read the{' '}
            <Link href="https://example.com/docs" style={styles.link}>
              getting started guide
            </Link>
            .
          </Text>
          <Footer reason="You get this because you signed up for Acme." />
        </Container>
      </Body>
    </Html>
  );
}
