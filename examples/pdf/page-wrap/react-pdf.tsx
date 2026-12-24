// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/page-wrap

import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import { Fragment, type ReactNode } from 'react';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import chapters from './chapters.json' with { type: 'json' };
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

function HR() {
  return <View style={styles.hr} />;
}

function ChapterHeading({
  number,
  children,
  break: breakBefore,
}: {
  number: string;
  children: ReactNode;
  break: boolean;
}) {
  return (
    <View style={styles.chapterHeading} break={breakBefore}>
      <Text style={styles.chapterNumber}>{number}</Text>
      <View style={styles.chapterRule} />
      <Text style={styles.chapterTitle}>{children}</Text>
      <View style={styles.chapterRule} />
    </View>
  );
}

export function PageWrap() {
  return (
    <Document {...metadata}>
      <Page style={styles.body}>
        <Text style={styles.header} fixed>
          Don Quijote de la Mancha
        </Text>

        <View style={styles.titleBlock}>
          <Text style={styles.title}>Don Quijote de la Mancha</Text>
          <HR />
          <Text style={styles.author}>Miguel de Cervantes</Text>
        </View>

        {chapters.map((chapter, index) => (
          <Fragment key={chapter.number}>
            <ChapterHeading number={chapter.number} break={index > 0}>
              {chapter.title}
            </ChapterHeading>

            <Image
              style={styles.chapterImage}
              src={index % 2 === 0 ? images.landscape : images.dusk}
            />

            {chapter.paragraphs.map((paragraph, i) => (
              <Text key={i} style={styles.text}>
                {paragraph}
              </Text>
            ))}
          </Fragment>
        ))}

        <Text
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) =>
            totalPages === undefined ? '' : `${pageNumber} / ${totalPages}`
          }
          fixed
        />
      </Page>
    </Document>
  );
}
