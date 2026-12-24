// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/resume

import { Document, Image, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { ReactNode } from 'react';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import { experienceData, type Layout, skills } from './data.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

function Title({ children }: { readonly children: ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

function Item({ children }: { readonly children: ReactNode }) {
  return (
    <View style={styles.item}>
      <Text style={styles.bulletPoint}>•</Text>
      <Text style={styles.itemContent}>{children}</Text>
    </View>
  );
}

function Header() {
  return (
    <View style={styles.header}>
      <View style={styles.detailColumn}>
        <Text style={styles.name}>Rowan Ashby</Text>
        <Text style={styles.subtitle}>Starward Master</Text>
      </View>
      <View style={styles.linkColumn}>
        <Link href="mailto:rowan@example.com" style={styles.link}>
          rowan@example.com
        </Link>
      </View>
    </View>
  );
}

function Education() {
  return (
    <View style={styles.education}>
      <Title>Education</Title>
      <Text style={styles.school}>Starward Academy</Text>
      <Text style={styles.degree}>Starward Master</Text>
      <Text style={styles.candidate}>A long, long time ago</Text>
    </View>
  );
}

function SkillEntry({
  name,
  entries,
}: {
  readonly name: string;
  readonly entries: ReadonlyArray<string>;
}) {
  return (
    <View>
      <Text style={styles.skillTitle}>{name}</Text>
      {entries.map((entry) => (
        <Item key={entry}>{entry}</Item>
      ))}
    </View>
  );
}

function Skills() {
  return (
    <View>
      <Title>Skills</Title>
      <SkillEntry name="Combat Abilities" entries={skills} />
    </View>
  );
}

function ExperienceEntry({ company, date, details, position }: (typeof experienceData)[number]) {
  return (
    <View style={styles.entryContainer}>
      <View style={styles.headerContainer}>
        <View style={styles.entryLeftColumn}>
          <Text style={styles.entryTitle}>{`${company} | ${position}`}</Text>
        </View>
        <View style={styles.entryRightColumn}>
          <Text style={styles.date}>{date}</Text>
        </View>
      </View>
      {details.map((detail) => (
        <Item key={detail}>{detail}</Item>
      ))}
    </View>
  );
}

function Experience({ layout }: { readonly layout: Layout }) {
  return (
    <View
      style={layout === 'narrow' ? [styles.experience, styles.experienceNarrow] : styles.experience}
    >
      <Title>Experience</Title>
      {experienceData.map((entry) => (
        <ExperienceEntry key={entry.company + entry.position} {...entry} />
      ))}
    </View>
  );
}

function leftColumnStyle(layout: Layout) {
  switch (layout) {
    case 'narrow':
      return [styles.leftColumn, styles.leftColumnNarrow];
    case 'landscape':
      return [styles.leftColumn, styles.leftColumnLandscape];
    default:
      return styles.leftColumn;
  }
}

function ResumePage({
  size,
  layout,
}: {
  readonly size: 'A4' | [number, number];
  readonly layout: Layout;
}) {
  return (
    <Page
      size={size}
      orientation={layout === 'landscape' ? 'landscape' : 'portrait'}
      style={styles.page}
    >
      <Header />
      <View
        style={layout === 'narrow' ? [styles.container, styles.containerNarrow] : styles.container}
      >
        <View style={leftColumnStyle(layout)}>
          <Image src={images.portrait} style={styles.image} />
          <Education />
          <Skills />
        </View>
        <Experience layout={layout} />
      </View>
      <Text
        style={layout === 'landscape' ? [styles.footer, styles.footerLandscape] : styles.footer}
      >
        This IS the candidate you are looking for
      </Text>
    </Page>
  );
}

export function Resume() {
  return (
    <Document
      {...metadata}
      author="Rowan Ashby"
      keywords="awesome, resume, space opera"
      subject="The resume of Rowan Ashby"
      title="Resume"
    >
      <ResumePage size="A4" layout="portrait" />
      <ResumePage size="A4" layout="landscape" />
      <ResumePage size={[380, 1250]} layout="narrow" />
    </Document>
  );
}
