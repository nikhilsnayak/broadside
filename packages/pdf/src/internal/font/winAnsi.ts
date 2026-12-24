// Ported from pdfkit's standard fonts (lib/font/afm.js, lib/font/standard.js), MIT License,
// Copyright (c) 2014 Devon Govett, and react-pdf's standard font and font store
// (packages/font/src: standard-font.ts, font-family.ts, index.ts), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

const winAnsi: Readonly<Record<number, number>> = {
  402: 131,
  8211: 150,
  8212: 151,
  8216: 145,
  8217: 146,
  8218: 130,
  8220: 147,
  8221: 148,
  8222: 132,
  8224: 134,
  8225: 135,
  8226: 149,
  8230: 133,
  8364: 128,
  8240: 137,
  8249: 139,
  8250: 155,
  710: 136,
  8482: 153,
  338: 140,
  339: 156,
  732: 152,
  352: 138,
  353: 154,
  376: 159,
  381: 142,
  382: 158,
  8208: 45,
  8209: 45,
  8192: 32,
  8193: 32,
  8194: 32,
  8195: 32,
  8196: 32,
  8197: 32,
  8198: 32,
  8200: 32,
  8201: 32,
  8202: 32,
  8287: 32,
  12288: 32,
  8199: 160,
  8239: 160,
  8722: 150,
};

export function outputCode(codePoint: number) {
  return winAnsi[codePoint] || codePoint;
}

export const characters: ReadonlyArray<string> = [
  ...Array.from({ length: 32 }, () => '.notdef'),
  ...(
    'space exclam quotedbl numbersign dollar percent ampersand quotesingle parenleft parenright ' +
    'asterisk plus comma hyphen period slash zero one two three four five six seven eight nine ' +
    'colon semicolon less equal greater question at A B C D E F G H I J K L M N O P Q R S T U V W X ' +
    'Y Z bracketleft backslash bracketright asciicircum underscore grave a b c d e f g h i j k l m ' +
    'n o p q r s t u v w x y z braceleft bar braceright asciitilde .notdef Euro .notdef ' +
    'quotesinglbase florin quotedblbase ellipsis dagger daggerdbl circumflex perthousand Scaron ' +
    'guilsinglleft OE .notdef Zcaron .notdef .notdef quoteleft quoteright quotedblleft ' +
    'quotedblright bullet endash emdash tilde trademark scaron guilsinglright oe .notdef zcaron ' +
    'ydieresis space exclamdown cent sterling currency yen brokenbar section dieresis copyright ' +
    'ordfeminine guillemotleft logicalnot hyphen registered macron degree plusminus twosuperior ' +
    'threesuperior acute mu paragraph periodcentered cedilla onesuperior ordmasculine ' +
    'guillemotright onequarter onehalf threequarters questiondown Agrave Aacute Acircumflex Atilde ' +
    'Adieresis Aring AE Ccedilla Egrave Eacute Ecircumflex Edieresis Igrave Iacute Icircumflex ' +
    'Idieresis Eth Ntilde Ograve Oacute Ocircumflex Otilde Odieresis multiply Oslash Ugrave Uacute ' +
    'Ucircumflex Udieresis Yacute Thorn germandbls agrave aacute acircumflex atilde adieresis aring ' +
    'ae ccedilla egrave eacute ecircumflex edieresis igrave iacute icircumflex idieresis eth ntilde ' +
    'ograve oacute ocircumflex otilde odieresis divide oslash ugrave uacute ucircumflex udieresis ' +
    'yacute thorn ydieresis'
  ).split(' '),
];
