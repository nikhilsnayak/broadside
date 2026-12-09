import { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';

describe('style', () => {
  it('merges calls, a later value overriding and undefined removing', () => {
    const view = Pdf.tags.view
      .style({ height: 10, width: 20, flex: 1 })
      .style({ width: 30, flex: undefined });
    assert.deepStrictEqual(view.elementProps['style'], { height: 10, width: 30, flex: undefined });
  });

  it('keeps props apart from the style', () => {
    const page = Pdf.tags.page.props({ size: 'A5' }).style({ padding: 4 });
    assert.deepStrictEqual(page.elementProps, { size: 'A5', style: { padding: 4 } });
  });
});

describe('children', () => {
  it('rejects text when the view is built', () => {
    assert.throws(
      () => Pdf.tags.view.children('hello' as never),
      /^<view> can't hold text in the pdf vocabulary; text goes inside text, link$/,
    );
  });
});
