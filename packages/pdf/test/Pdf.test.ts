import { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';

describe('style', () => {
  it('merges calls, a later value overriding and undefined removing', () => {
    const view = Pdf.tags.view
      .style({ height: 10, width: 20, flex: 1 })
      .style({ width: 30, flex: undefined });
    assert.deepStrictEqual(view.elementProps.style, { height: 10, width: 30, flex: undefined });
  });

  it('keeps props apart from the style', () => {
    const page = Pdf.tags.page.props({ size: 'A5' }).style({ padding: 4 });
    assert.deepStrictEqual(page.elementProps, { size: 'A5', style: { padding: 4 } });
  });
});

describe('children', () => {
  it('rejects text when the view is built', () => {
    assert.throws(() => {
      Pdf.tags.view.children('hello' as never);
    }, /^<view> can't hold text in the pdf vocabulary; text goes inside text, link$/u);
    assert.throws(() => {
      Pdf.tags.document.children('hello' as never);
    }, /^<document> can't hold text in the pdf vocabulary; text goes inside text, link$/u);
  });
});

describe('types', () => {
  it('rule out children on an image and a style on the document', () => {
    // @ts-expect-error an image holds no children
    assert.isUndefined(Pdf.tags.image.children);
    assert.throws(() => {
      // @ts-expect-error an image isn't called with children
      Pdf.tags.image();
    });
    // @ts-expect-error a document has no style
    assert.isUndefined(Pdf.tags.document.style);
  });

  it('rule out an image, an image background or a link without a src', () => {
    const { image, imageBackground, link, view } = Pdf.tags;
    // @ts-expect-error the image has no src
    view.children(image);
    // @ts-expect-error the image background has no src
    view.children(imageBackground);
    // @ts-expect-error the link has no src
    assert.isFunction(link.children);
    // @ts-expect-error the props have no src
    image.props({ id: 'a' });
    // @ts-expect-error a src can't be unset
    image.prop('src', 'a.png').prop('src', undefined);
    assert.isDefined(view.children(image.prop('src', 'a.png'), link.prop('src', '#a')));
  });

  it('rule out attributes, a partial border and an unknown tag', () => {
    // @ts-expect-error an attribute takes no value
    Pdf.tags.document.attr('title', 'x');
    // @ts-expect-error an attribute takes no value
    Pdf.tags.view.attrs({ id: 'x' });
    // @ts-expect-error a border needs a style and a color
    Pdf.tags.view.style({ border: 1 });
    // @ts-expect-error a border needs a color
    Pdf.tags.view.style({ borderTop: '1 solid' });
    // @ts-expect-error there is no such tag
    assert.isUndefined(Pdf.tags.imge);
  });
});
