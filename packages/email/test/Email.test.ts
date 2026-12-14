import { Email } from '@broadside/email';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Schema from 'effect/Schema';
import type { View } from 'effect/ui';
import * as Renderer from 'effect/ui/Renderer';

type View = (h: Email.H<never>) => View.Content<never, never>;

const render = (view: View) =>
  Renderer.prerender(
    Email.component({
      name: 'Probe',
      model: Schema.Struct({}),
      message: Schema.Never,
    }).make({ init: () => ({}), update: {}, view }),
    {},
    { budget: 0, elements: [Email.name] },
  );

const rootOf = Effect.fnUntraced(function* (view: View) {
  const { nodes } = yield* render(view);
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

  it.effect('styles void tags', () =>
    Effect.gen(function* () {
      const img = yield* rootOf((h) => h.img.style({ display: 'block' }).class('logo'));
      assert.deepStrictEqual(img.attrs, { style: 'display:block', class: 'logo' });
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

  it.effect('sets the id attribute', () =>
    Effect.gen(function* () {
      const table = yield* rootOf((h) => h.table.id('main'));
      assert.strictEqual(table.attrs.id, 'main');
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

  it.effect('holds Outlook-only markup in mso', () =>
    Effect.gen(function* () {
      const mso = yield* rootOf((h) => h.mso(h.i('x')));
      assert.strictEqual(mso.tag, 'mso');
      assert.deepStrictEqual(mso.children, [
        {
          _tag: 'Element',
          tag: 'i',
          attrs: {},
          props: {},
          children: [{ _tag: 'Text', text: 'x' }],
        },
      ]);
    }),
  );
});

const Welcome = Email.component({
  name: 'Welcome',
  props: Schema.Struct({ name: Schema.String }),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  view: (h) => h.body(h.p(`Hi ${h.props.name}`)),
});

it.effect('renders a template from its props', () =>
  Effect.gen(function* () {
    const { failures, nodes } = yield* Renderer.prerender(
      Welcome,
      { name: 'Ada' },
      { budget: 0, elements: [Email.name] },
    );
    assert.deepStrictEqual(failures, []);
    const [range] = nodes;
    assert(range?._tag === 'Range');
    const [body] = range.children;
    assert(body?._tag === 'Element' && body.tag === 'body');
    assert.deepStrictEqual(body.children, [
      {
        _tag: 'Element',
        tag: 'p',
        attrs: {},
        props: {},
        children: [{ _tag: 'Text', text: 'Hi Ada' }],
      },
    ]);
  }),
);
