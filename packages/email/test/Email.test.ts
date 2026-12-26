import { Email } from '@broadside/email';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Renderer from 'effect/ui/Renderer';

import { template, type Template } from './utils/render.ts';

function prerender(view: Template) {
  return Renderer.prerender(template(view), {}, { budget: 0, elements: [Email.name] });
}

const rootOf = Effect.fnUntraced(function* (view: Template) {
  const { nodes } = yield* prerender(view);
  const [range] = nodes;
  const root = range?._tag === 'Range' ? range.children[0] : range;
  assert(root?._tag === 'Element', 'the view renders one element');
  return root;
});

describe('style', () => {
  it.effect('merges later calls into earlier ones, keeping each property in place', () =>
    Effect.gen(function* () {
      const p = yield* rootOf((h) =>
        h.p.style({ color: 'red', margin: 0 }).style({ padding: 12, color: 'blue' }),
      );
      assert.deepStrictEqual(p.attrs, { style: 'color:blue;margin:0;padding:12px' });
    }),
  );

  it.effect('removes a property set to undefined, null, false or ""', () =>
    Effect.gen(function* () {
      const p = yield* rootOf((h) =>
        h.p
          .style({ color: 'red', margin: 0, padding: 4, border: 'none', width: 10 })
          .style({ color: undefined, padding: null, border: false, width: '' }),
      );
      assert.deepStrictEqual(p.attrs, { style: 'margin:0' });
    }),
  );

  it.effect('removes the style attribute when no property is left', () =>
    Effect.gen(function* () {
      const p = yield* rootOf((h) => h.p.style({ color: 'red' }).style({ color: undefined }));
      assert.deepStrictEqual(p.attrs, {});
      assert.deepStrictEqual(p.props, {});
    }),
  );

  it('returns the same builder when nothing changes', () => {
    const p = Email.tags.p as Email.Element<never>;
    assert.strictEqual(p.style({}), p);
    assert.strictEqual(p.style({ color: undefined }), p);
  });

  it.effect('merges into declarations set with attr, by property name', () =>
    Effect.gen(function* () {
      const p = yield* rootOf((h) =>
        h.p
          .attr('style', 'position:absolute; COLOR: red;background:url(a;b.png)')
          .style({ color: 'blue', margin: 0 }),
      );
      assert.deepStrictEqual(p.attrs, {
        style: 'position:absolute;color:blue;background:url(a;b.png);margin:0',
      });
    }),
  );
});

describe('class and id', () => {
  it.effect('appends class tokens and skips holes', () =>
    Effect.gen(function* () {
      const td = yield* rootOf((h) => h.td.class('stack', false).class(undefined, 'wide'));
      assert.strictEqual(td.attrs.class, 'stack wide');
    }),
  );

  it.effect('writes no class attribute when every token is a hole', () =>
    Effect.gen(function* () {
      const td = yield* rootOf((h) => h.td.class(false, null, undefined, ''));
      assert.deepStrictEqual(td.attrs, {});
    }),
  );
});

describe('tags', () => {
  it('installs exactly the container tags, the void tags and mso', () => {
    assert.deepStrictEqual(
      Object.keys(Email.tags).toSorted(),
      [...Email.containerTags, ...Email.voidTags, 'mso'].toSorted(),
    );
  });

  it.effect('keeps the core text node and lets text go anywhere', () =>
    Effect.gen(function* () {
      const td = yield* rootOf((h) => h.td('Hi ', h.text('there')));
      assert.deepStrictEqual(td.children, [{ _tag: 'Text', text: 'Hi there' }]);
    }),
  );
});
