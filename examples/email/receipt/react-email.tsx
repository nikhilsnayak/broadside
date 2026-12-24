import {
  Body,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Preview,
  Row,
  Section,
  Text,
} from 'react-email';

import { price, total } from '../shared/data.ts';
import { Footer } from '../shared/footer/react-email.tsx';
import type { ReceiptProps } from '../shared/schemas.ts';
import { receipt, styles } from '../shared/styles.ts';

export function Receipt(props: typeof ReceiptProps.Type) {
  return (
    <Html>
      <Head />
      <Preview>{`Your Acme receipt for order ${props.order}`}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.heading}>Thanks for your order</Heading>
          <Section>
            <Row>
              <Column>
                <Text style={receipt.label}>Order</Text>
                <Text style={receipt.value}>{props.order}</Text>
              </Column>
              <Column>
                <Text style={receipt.label}>Date</Text>
                <Text style={receipt.value}>{props.date}</Text>
              </Column>
            </Row>
          </Section>
          <Section style={{ marginTop: '24px' }}>
            {props.items.map((item) => (
              <Row key={item.name} style={receipt.item}>
                <Column style={{ width: '64px' }}>
                  <Img
                    src={item.image}
                    width="48"
                    height="48"
                    alt={item.name}
                    style={receipt.thumb}
                  />
                </Column>
                <Column>
                  <Text style={receipt.name}>{item.name}</Text>
                  <Text style={receipt.detail}>{item.detail}</Text>
                </Column>
                <Column>
                  <Text style={receipt.price}>{price(item.cents)}</Text>
                </Column>
              </Row>
            ))}
          </Section>
          <Hr style={styles.hr} />
          <Text style={receipt.total}>{`Total ${total(props.items)}`}</Text>
          <Footer reason="You get this because you ordered from Acme." />
        </Container>
      </Body>
    </Html>
  );
}
