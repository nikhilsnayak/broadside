import { Hr, Link, Section, Text } from 'react-email';

import type { FooterProps } from '../schemas.ts';
import { styles } from '../styles.ts';

export function Footer({ reason }: typeof FooterProps.Type) {
  return (
    <Section>
      <Hr style={styles.hr} />
      <Text style={styles.footer}>
        {`${reason} `}
        <Link href="https://example.com/preferences" style={styles.link}>
          Email preferences
        </Link>
      </Text>
      <Text style={styles.footer}>Acme, 1 Example Street, Springfield</Text>
    </Section>
  );
}
