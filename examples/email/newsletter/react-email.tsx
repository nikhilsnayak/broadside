import {
  Body,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from 'react-email';

import { pairs } from '../shared/data.ts';
import { Footer } from '../shared/footer/react-email.tsx';
import type { NewsletterProps } from '../shared/schemas.ts';
import { newsletter, styles } from '../shared/styles.ts';

export function Newsletter(props: typeof NewsletterProps.Type) {
  return (
    <Html lang="en-GB">
      <Head />
      <Preview>{`What's new at Acme in ${props.month}`}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Img
            src="https://example.com/news/hero.png"
            width="520"
            height="200"
            alt="Acme product news"
            style={newsletter.image}
          />
          <Heading style={styles.heading}>{`What's new in ${props.month}`}</Heading>
          <Text style={styles.text}>
            {`The ${props.articles.length} biggest changes from the last month.`}
          </Text>
          {pairs(props.articles).map((pair) => (
            <Section key={pair[0]?.title} style={{ marginTop: '16px' }}>
              <Row>
                {pair.map((article) => (
                  <Column key={article.title} style={newsletter.column}>
                    <Img
                      src={article.image}
                      width="244"
                      height="120"
                      alt={article.title}
                      style={newsletter.image}
                    />
                    <Heading as="h3" style={newsletter.title}>
                      {article.title}
                    </Heading>
                    <Text style={newsletter.summary}>{article.summary}</Text>
                    <Link href={article.href} style={styles.link}>
                      Read more
                    </Link>
                  </Column>
                ))}
              </Row>
            </Section>
          ))}
          <Hr style={styles.hr} />
          <Heading as="h2" style={newsletter.subheading}>
            Coming next
          </Heading>
          <Text style={styles.text}>Scheduled deploys, and a redesigned settings page.</Text>
          <Footer reason="You get this because you have an Acme account." />
        </Container>
      </Body>
    </Html>
  );
}
