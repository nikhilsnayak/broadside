import { Markdown } from '@broadside/email/kit';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { bodyOf } from '../utils/render.ts';

describe('Markdown', () => {
  it.effect('styles headings, emphasis, code, links and strikethrough', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, {
          props: {
            source:
              '# Hi\n\nSome *em* and **bold** and `code` [link](https://x.y "T").\n\n- a\n- b\n\n~~gone~~',
          },
        }),
      );
      assert.strictEqual(
        html,
        '<body><div><h1 style="font-weight:500;padding-top:20px;font-size:2.5rem">Hi</h1><p>Some <em style="font-style:italic">em</em> and <strong style="font-weight:bold">bold</strong> and <code style="color:#212529;font-size:87.5%;display:inline;background: #f8f8f8;font-family:SFMono-Regular,Menlo,Monaco,Consolas,monospace;word-wrap:break-word">code</code> <a href="https://x.y" target="_blank" title="T" style="color:#007bff;text-decoration:underline;background-color:transparent">link</a>.</p>\n<ul>\n<li>a</li>\n<li>b</li>\n</ul>\n<p><del>gone</del></p>\n</div></body>',
      );
    }),
  );

  it.effect('styles each heading level', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, {
          props: { source: '## Two\n### Three\n#### Four\n##### Five\n###### Six\n\npara' },
        }),
      );
      assert.strictEqual(
        html,
        '<body><div><h2 style="font-weight:500;padding-top:20px;font-size:2rem">Two</h2><h3 style="font-weight:500;padding-top:20px;font-size:1.75rem">Three</h3><h4 style="font-weight:500;padding-top:20px;font-size:1.5rem">Four</h4><h5 style="font-weight:500;padding-top:20px;font-size:1.25rem">Five</h5><h6 style="font-weight:500;padding-top:20px;font-size:1rem">Six</h6><p>para</p>\n</div></body>',
      );
    }),
  );

  it.effect('writes a code block in pre and code', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, { props: { source: "```js\nconst a = 1 < 2 && 'x';\n```\n\nafter" } }),
      );
      assert.strictEqual(
        html,
        '<body><div><pre style="color:#212529;font-size:87.5%;display:block;background: #f8f8f8;font-family:SFMono-Regular,Menlo,Monaco,Consolas,monospace;padding-top:10px;padding-right:10px;padding-left:10px;padding-bottom:1px;margin-bottom:20px;word-wrap:break-word"><code>const a = 1 &lt; 2 &amp;&amp; &#x27;x&#x27;;\n</code></pre>\n<p>after</p>\n</div></body>',
      );
    }),
  );

  it.effect('writes block quotes', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, { props: { source: '> quoted *text*\n> more\n\n> second' } }),
      );
      assert.strictEqual(
        html,
        '<body><div><blockquote style="background:#f9f9f9;border-left:10px solid #ccc;margin:1.5em 10px;padding:1em 10px">\n<p>quoted <em style="font-style:italic">text</em>\nmore</p>\n</blockquote>\n<blockquote style="background:#f9f9f9;border-left:10px solid #ccc;margin:1.5em 10px;padding:1em 10px">\n<p>second</p>\n</blockquote>\n</div></body>',
      );
    }),
  );

  it.effect('nests lists', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, { props: { source: '- a\n  - b\n  - c\n- d' } }),
      );
      assert.strictEqual(
        html,
        '<body><div><ul>\n<li>a<ul>\n<li>b</li>\n<li>c</li>\n</ul>\n</li>\n<li>d</li>\n</ul>\n</div></body>',
      );
    }),
  );

  it.effect('writes rules', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Markdown(h, { props: { source: 'a\n\n---\n\nb' } }));
      assert.strictEqual(html, '<body><div><p>a</p>\n<hr/>\n<p>b</p>\n</div></body>');
    }),
  );

  it.effect('writes hard breaks and keeps soft ones', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, { props: { source: 'line one  \nline two\nsoft' } }),
      );
      assert.strictEqual(html, '<body><div><p>line one<br/>line two\nsoft</p>\n</div></body>');
    }),
  );

  it.effect('leaves out an empty title', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, {
          props: {
            source: '[a](/b "") ![i](/c.png "")',
            markdownCustomStyles: { link: {}, image: {} },
          },
        }),
      );
      assert.strictEqual(
        html,
        '<body><div><p><a href="/b" target="_blank">a</a> <img src="/c.png" alt="i"/></p>\n</div></body>',
      );
    }),
  );

  it.effect('writes images with their alt and title', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, { props: { source: '![Alt "q"](https://x.y/i.png "Title")' } }),
      );
      assert.strictEqual(
        html,
        '<body><div><p><img src="https://x.y/i.png" alt="Alt &quot;q&quot;" title="Title"/></p>\n</div></body>',
      );
    }),
  );

  it.effect('writes tables with their alignments', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, {
          props: { source: '| A | B | C |\n|:--|:-:|--:|\n| 1 | 2 | 3 |\n| x | *y* | `z` |' },
        }),
      );
      assert.strictEqual(
        html,
        '<body><div><table role="presentation">\n<thead>\n<tr>\n<th align="left">A</th>\n<th align="center">B</th>\n<th align="right">C</th>\n</tr>\n</thead>\n<tbody><tr>\n<td align="left">1</td>\n<td align="center">2</td>\n<td align="right">3</td>\n</tr>\n<tr>\n<td align="left">x</td>\n<td align="center"><em style="font-style:italic">y</em></td>\n<td align="right"><code style="color:#212529;font-size:87.5%;display:inline;background: #f8f8f8;font-family:SFMono-Regular,Menlo,Monaco,Consolas,monospace;word-wrap:break-word">z</code></td>\n</tr>\n</tbody></table>\n</div></body>',
      );
    }),
  );

  it.effect('writes autolinks', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, { props: { source: 'see https://x.y and <https://a.b>' } }),
      );
      assert.strictEqual(
        html,
        '<body><div><p>see <a href="https://x.y" target="_blank" style="color:#007bff;text-decoration:underline;background-color:transparent">https://x.y</a> and <a href="https://a.b" target="_blank" style="color:#007bff;text-decoration:underline;background-color:transparent">https://a.b</a></p>\n</div></body>',
      );
    }),
  );

  it.effect('writes an empty div for no Markdown', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Markdown(h, { props: { source: '' } }));
      assert.strictEqual(html, '<body><div></div></body>');
    }),
  );

  it.effect("replaces a default style per element, and takes the div's style and class", () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, {
          props: {
            source: '# T\n\nA [l](https://x.y).',
            markdownCustomStyles: {
              h1: { fontSize: 24, color: 'red', fontWeight: 700 },
              link: { color: 'green' },
              p: { margin: 0, lineHeight: 1.5 },
            },
          },
        })
          .style({ padding: 8 })
          .class('m'),
      );
      assert.strictEqual(
        html,
        '<body><div class="m" style="padding:8px"><h1 style="font-size:24px;color:red;font-weight:700">T</h1><p style="margin:0px;line-height:1.5">A <a href="https://x.y" target="_blank" style="color:green">l</a>.</p>\n</div></body>',
      );
    }),
  );

  it.effect('writes raw HTML as text', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, {
          props: { source: '<b onclick="x()">raw</b> and <i>i</i>\n\n<div>block</div>' },
        }),
      );
      assert.strictEqual(
        html,
        '<body><div><p>&lt;b onclick=&quot;x()&quot;&gt;raw&lt;/b&gt; and &lt;i&gt;i&lt;/i&gt;</p>\n<p>&lt;div&gt;block&lt;/div&gt;</p>\n</div></body>',
      );
    }),
  );

  it.effect('keeps the text of a link or image with a disallowed URL', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, { props: { source: '[bad](javascript:alert(1)) ![logo](javascript:x) ok' } }),
      );
      assert.strictEqual(html, '<body><div><p>bad logo ok</p>\n</div></body>');
    }),
  );

  it.effect('loosens a list with a two-paragraph item', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, { props: { source: '- a\n\n  second para\n- b' } }),
      );
      assert.strictEqual(
        html,
        '<body><div><ul>\n<li><p>a</p>\n<p>second para</p>\n</li>\n<li><p>b</p>\n</li>\n</ul>\n</div></body>',
      );
    }),
  );

  it.effect('fits each table row to the header', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, {
          props: { source: '| A | B | C |\n|---|---|---|\n| only |\n| 1 | 2 | 3 | 4 |' },
        }),
      );
      assert.strictEqual(
        html,
        '<body><div><table role="presentation">\n<thead>\n<tr>\n<th>A</th>\n<th>B</th>\n<th>C</th>\n</tr>\n</thead>\n<tbody><tr>\n<td>only</td>\n<td></td>\n<td></td>\n</tr>\n<tr>\n<td>1</td>\n<td>2</td>\n<td>3</td>\n</tr>\n</tbody></table>\n</div></body>',
      );
    }),
  );

  it.effect('leaves out empty style values and HTML comments', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, {
          props: {
            source: 'a <!-- c --> b',
            markdownCustomStyles: { p: { color: '', margin: undefined, fontSize: 12 } },
          },
        }),
      );
      assert.strictEqual(html, '<body><div><p style="font-size:12px">a  b</p>\n</div></body>');
    }),
  );

  it.effect('writes a loose list tight', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Markdown(h, { props: { source: '- a\n\n- b' } }));
      assert.strictEqual(html, '<body><div><ul>\n<li>a</li>\n<li>b</li>\n</ul>\n</div></body>');
    }),
  );

  it.effect('puts chained children after the Markdown', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Markdown(h, { props: { source: 'a' } }).children(h.p('after')),
      );
      assert.strictEqual(html, '<body><div><p>a</p>\n<p>after</p></div></body>');
    }),
  );
});
