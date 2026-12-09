// Ported from react-pdf's script itemizer (packages/textkit/src/engines/scriptItemizer), MIT
// License, Copyright (c) 2017-present Diego Muracciole, with `\p{Script=…}` in place of
// unicode-properties.

const scripts = (
  'Latin Bopomofo Greek Coptic Cyrillic Armenian Hebrew Arabic Syriac Thaana Nko Samaritan ' +
  'Mandaic Devanagari Bengali Gurmukhi Gujarati Oriya Tamil Telugu Kannada Malayalam Sinhala Thai ' +
  'Lao Tibetan Myanmar Georgian Hangul Ethiopic Cherokee Canadian_Aboriginal Ogham Runic Tagalog ' +
  'Hanunoo Buhid Tagbanwa Khmer Mongolian Limbu Tai_Le New_Tai_Lue Buginese Tai_Tham Balinese ' +
  'Sundanese Batak Lepcha Ol_Chiki Braille Glagolitic Tifinagh Han Hiragana Katakana Yi Lisu Vai ' +
  'Bamum Syloti_Nagri Phags_Pa Saurashtra Kayah_Li Rejang Javanese Cham Tai_Viet Meetei_Mayek'
)
  .split(' ')
  .map((name) => [name, new RegExp(`^\\p{Script=${name}}$`, 'u')] as const);

const known = new Map<number, string | undefined>();

const scriptOf = (unit: number): string | undefined => {
  if (unit >= 0xd800 && unit <= 0xf8ff) {
    return 'null';
  }
  if (known.has(unit)) {
    return known.get(unit);
  }
  const char = String.fromCharCode(unit);
  const script = scripts.find(([, pattern]) => pattern.test(char))?.[0];
  known.set(unit, script);
  return script;
};

export interface ScriptRun {
  readonly start: number;
  readonly end: number;
  readonly script: string;
}

export const itemize = (text: string): ReadonlyArray<ScriptRun> => {
  const runs: Array<ScriptRun> = [];
  let last = 'Unknown';
  let lastIndex = 0;
  for (let index = 0; index < text.length; index += 1) {
    const script = scriptOf(text.charCodeAt(index));
    if (script !== undefined && script !== last) {
      if (last !== 'Unknown') {
        runs.push({ start: lastIndex, end: index, script: last });
      }
      lastIndex = index;
      last = script;
    }
  }
  if (lastIndex < text.length) {
    runs.push({ start: lastIndex, end: text.length, script: last });
  }
  return runs;
};
