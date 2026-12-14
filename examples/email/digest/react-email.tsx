import { Body, Container, Head, Html, Markdown, Preview } from 'react-email';

import type { DigestProps } from '../shared/data.ts';
import { Footer } from '../shared/footer/react-email.tsx';
import { styles } from '../shared/styles.ts';

export const Digest = (props: typeof DigestProps.Type) => (
  <Html>
    <Head />
    <Preview>This week in Acme</Preview>
    <Body style={styles.body}>
      <Container style={styles.container}>
        <Markdown
          markdownCustomStyles={{ h1: { fontSize: '28px' }, h2: { fontSize: '20px' } }}
          markdownContainerStyles={{ color: '#374151' }}
        >
          {props.source}
        </Markdown>
        <Footer reason="You get this weekly because you follow these projects." />
      </Container>
    </Body>
  </Html>
);
