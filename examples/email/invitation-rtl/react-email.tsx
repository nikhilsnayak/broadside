import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from 'react-email';

import type { InvitationProps } from '../shared/schemas.ts';
import { styles } from '../shared/styles.ts';

export function Invitation(props: typeof InvitationProps.Type) {
  return (
    <Html dir="rtl" lang="ar">
      <Head />
      <Preview>{`دعوة للانضمام إلى ${props.team}`}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.heading}>{`مرحبًا ${props.name}`}</Heading>
          <Text style={styles.text}>
            {`دعاك ${props.inviter} للانضمام إلى فريق ${props.team} على Acme.`}
          </Text>
          <Section style={styles.actions}>
            <Button href="https://example.com/invite" style={styles.button}>
              قبول الدعوة
            </Button>
          </Section>
          <Text style={styles.footer}>تنتهي صلاحية هذه الدعوة بعد سبعة أيام.</Text>
        </Container>
      </Body>
    </Html>
  );
}
