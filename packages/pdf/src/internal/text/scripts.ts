// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/engines/scriptItemizer/index.ts
// - unicode-properties: data.js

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

const scriptByUnit = new Map<number, string | undefined>();

function isSurrogateOrPrivateUse(unit: number) {
  return unit >= 0xd800 && unit <= 0xf8ff;
}

function scriptOf(unit: number): string | undefined {
  if (isSurrogateOrPrivateUse(unit)) {
    return 'Unsupported';
  }
  if (scriptByUnit.has(unit)) {
    return scriptByUnit.get(unit);
  }
  const char = String.fromCharCode(unit);
  const script = scripts.find(([, pattern]) => pattern.test(char))?.[0];
  scriptByUnit.set(unit, script);
  return script;
}

export function scriptStarts(text: string): ReadonlyMap<number, string> {
  const starts = new Map<number, string>();
  let last: string | undefined;
  for (let index = 0; index < text.length; index += 1) {
    const script = scriptOf(text.charCodeAt(index));
    if (script !== undefined && script !== last) {
      starts.set(index, script);
      last = script;
    }
  }
  return starts;
}
