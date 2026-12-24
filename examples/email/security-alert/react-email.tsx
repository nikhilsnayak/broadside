import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from 'react-email';

import { Footer } from '../shared/footer/react-email.tsx';
import type { SecurityAlertProps } from '../shared/schemas.ts';
import { alert, darkMode, styles } from '../shared/styles.ts';

function Row({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <tr>
      <td align="left" style={alert.label}>
        {label}
      </td>
      <td align="right" style={alert.value} className="dark-text">
        {value}
      </td>
    </tr>
  );
}

const outlook =
  '<!--[if mso]><p style="color:#374151;font-size:14px;margin:0 0 16px">Outlook may hide this button. Go to example.com/security instead.</p><![endif]-->';

export function SecurityAlert(props: typeof SecurityAlertProps.Type) {
  return (
    <Html>
      <Head>
        <title>New sign-in to your Acme account</title>
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
        <style>{darkMode}</style>
      </Head>
      <Preview useTitleTag={false}>{`New sign-in from ${props.device}`}</Preview>
      <Body style={styles.body} className="dark-body">
        <Container style={styles.container} tdClassName="dark-card">
          <Heading mt={0} mb={16} style={alert.heading} className="dark-text">
            New sign-in to your account
          </Heading>
          <Text style={styles.text}>
            {`Hi ${props.name}, someone signed in to your Acme account. If it was you, there's nothing to do.`}
          </Text>
          <table
            width="100%"
            cellPadding="0"
            cellSpacing="0"
            role="presentation"
            bgcolor="#f3f4f6"
            className="dark-card"
            style={alert.details}
          >
            <tbody>
              <Row label="Device" value={props.device} />
              <Row label="Location" value={props.location} />
              <Row label="Time" value={props.time} />
            </tbody>
          </table>
          <div dangerouslySetInnerHTML={{ __html: outlook }} />
          <Section style={styles.actions}>
            <Button href="https://example.com/security" style={styles.button}>
              Review your account
            </Button>
          </Section>
          <Footer reason="You get this because of a sign-in to your account." />
        </Container>
      </Body>
    </Html>
  );
}
