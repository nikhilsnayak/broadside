/**
 * Loads the images and fonts a PDF template draws: the `Assets` service, its default,
 * a layer that reads files and a layer of font files.
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as Context from 'effect/Context';
import * as Data from 'effect/Data';
import * as Effect from 'effect/Effect';
import * as FileSystem from 'effect/FileSystem';
import type { HttpClient } from 'effect/http';
import * as Layer from 'effect/Layer';
import * as Path from 'effect/Path';

import { dataUrlPrefix, decodeBase64, owned, reasonOf } from './internal/bytes.ts';
import { Fonts } from './internal/font/fontLoader.ts';
import { corruptFont, failingWith, fontParser, type ParseFont } from './internal/font/parseFont.ts';
import { fontResolver, type Face } from './internal/font/resolveFont.ts';

/**
 * An image or a font file fetched by URL or path, with the options of a `fetch` request.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type AssetRequest = {
  readonly uri: string;
  readonly headers?: Readonly<Record<string, string>> | undefined;
  readonly credentials?: 'omit' | 'same-origin' | 'include' | undefined;
} & (
  | { readonly method?: 'GET' | undefined; readonly body?: undefined }
  | {
      readonly method: 'POST' | 'PUT' | 'DELETE' | 'PATCH';
      readonly body?: string | Uint8Array | undefined;
    }
);

/**
 * An image's or a font's `src`: its bytes, a `data:` URL, or a URL or path to load,
 * alone or as a request.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type AssetInput = string | Uint8Array | AssetRequest;

/**
 * Where an image or font that failed came from: a URL or path, bytes, or a `data:`
 * URL, kept as its media type and encoding.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type AssetSource = Data.TaggedEnum<{
  Location: { readonly uri: string };
  Bytes: {};
  DataUrl: { readonly prefix: string };
}>;

/**
 * Builds and matches an `AssetSource`.
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export const AssetSource: Data.TaggedEnum.Constructor<AssetSource> = Data.taggedEnum<AssetSource>();

const describe = AssetSource.$match({
  Location: ({ uri }) => uri,
  Bytes: () => 'the given bytes',
  DataUrl: ({ prefix }) => `${prefix}…`,
});

/**
 * The bytes couldn't be fetched or read.
 *
 * @stability experimental
 * @category errors
 * @since 0.1.0
 */
export class LoadError extends Data.TaggedError('LoadError')<{
  readonly message: string;
  readonly cause?: unknown;
}> {}

/**
 * The format isn't one the renderer reads. An image must be a PNG or a JPEG,
 * or a base64 `data:` URL of one, in a color model the renderer can draw. A
 * font must be a single TrueType, OpenType or WOFF font.
 *
 * @stability experimental
 * @category errors
 * @since 0.1.0
 */
export class UnsupportedError extends Data.TaggedError('UnsupportedError')<{
  readonly message: string;
  readonly cause?: unknown;
}> {}

/**
 * The image or font claims a supported format but can't be read as one.
 *
 * **Details**
 *
 * Only damage found while reading the file is reported. An opaque PNG that
 * isn't interlaced is embedded as it is, without decoding its pixels.
 *
 * @stability experimental
 * @category errors
 * @since 0.1.0
 */
export class CorruptError extends Data.TaggedError('CorruptError')<{
  readonly message: string;
  readonly cause?: unknown;
}> {}

/**
 * Why an image or font failed: it couldn't be loaded, its format isn't supported, or
 * it can't be read.
 *
 * @stability experimental
 * @category errors
 * @since 0.1.0
 */
export type AssetErrorReason = LoadError | UnsupportedError | CorruptError;

/**
 * An image or font that couldn't be loaded or decoded, with where it came from and
 * why. Recover from one reason with `Effect.catchReason`.
 *
 * **Example** (An empty file when an image can't be loaded)
 *
 * ```ts
 * import { PdfAssets, PdfRender } from "@broadside/pdf"
 * import { Effect } from "effect"
 *
 * declare const pdf: Effect.Effect<
 *   Uint8Array<ArrayBuffer>,
 *   PdfRender.RenderError | PdfRender.CharacterError | PdfAssets.AssetError
 * >
 *
 * const recovered = pdf.pipe(
 *   Effect.catchReason("AssetError", "LoadError", () => Effect.succeed(new Uint8Array()))
 * )
 * ```
 *
 * @stability experimental
 * @category errors
 * @since 0.1.0
 */
export class AssetError extends Data.TaggedError('AssetError')<{
  readonly source: AssetSource;
  readonly reason: AssetErrorReason;
}> {
  override get message(): string {
    return `Can't load ${describe(this.source)}: ${this.reason.message}`;
  }
  override get cause(): unknown {
    return this.reason.cause;
  }
}

/**
 * Loads an image's or a font's bytes. Bytes and `data:` URLs don't go through it.
 *
 * @stability experimental
 * @category services
 * @since 0.1.0
 */
export interface Assets {
  readonly load: (request: AssetRequest) => Effect.Effect<Uint8Array, AssetError>;
}

function failed(uri: string, cause: unknown) {
  return new AssetError({
    source: AssetSource.Location({ uri }),
    reason: new LoadError({ message: reasonOf(cause), cause }),
  });
}

// oxlint-disable-next-line oxc/no-async-await, effecttsgo/async-function -- The default loader is one web-standard fetch
async function fetchBytes(
  { uri, method, headers, body, credentials }: AssetRequest,
  signal: AbortSignal,
) {
  // oxlint-disable-next-line effecttsgo/global-fetch -- An HttpClient would be one more service to provide
  const response = await fetch(uri, {
    method: method ?? 'GET',
    ...(headers === undefined ? {} : { headers }),
    ...(body === undefined ? {} : { body: typeof body === 'string' ? body : owned(body) }),
    ...(credentials === undefined ? {} : { credentials }),
    signal,
  });
  if (!response.ok) {
    throw new Error(`the server answered ${response.status}`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

const fetched: Assets = {
  load: (request) =>
    /^https?:/iu.test(request.uri)
      ? Effect.tryPromise({
          try: (signal) => fetchBytes(request, signal),
          catch: (cause) => failed(request.uri, cause),
        })
      : Effect.fail(
          new AssetError({
            source: AssetSource.Location({ uri: request.uri }),
            reason: new LoadError({
              message:
                'the default PdfAssets loads http and https URLs; provide PdfAssets.layerPlatform to read files',
            }),
          }),
        ),
};

/**
 * The service that loads images and fonts. Its default fetches `http:` and `https:`
 * URLs with the global `fetch`, and fails on anything else.
 *
 * **Details**
 *
 * Replace it with a layer, as `layerPlatform` does, to read files or to
 * load them some other way.
 *
 * @stability experimental
 * @category references
 * @since 0.1.0
 */
export const Assets: Context.Reference<Assets> = Context.Reference<Assets>(
  '@broadside/pdf/PdfAssets/Assets',
  { defaultValue: () => fetched },
);

const scheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/u;

/**
 * Ported from, with licenses in THIRD_PARTY_NOTICES.md:
 * - react-pdf: packages/image/src/resolve.ts
 */
function filePath(path: Path.Path, uri: string): Effect.Effect<string | undefined, unknown> {
  if (URL.canParse(uri)) {
    const url = new URL(uri);
    return url.protocol === 'file:' && !url.username && !url.password && !url.host
      ? path.fromFileUrl(url)
      : Effect.undefined;
  }
  return Effect.succeed(uri === '' || scheme.test(uri) ? undefined : path.resolve(uri));
}

/**
 * Loads `http:` and `https:` URLs through `HttpClient`, and `file:` URLs and
 * paths through `FileSystem`, a relative path from the working directory.
 *
 * **Details**
 *
 * Provide the services for your platform, for instance `NodeServices.layer`
 * and `FetchHttpClient.layer`. A request's `credentials` are ignored, as
 * `HttpClient` has no such option.
 *
 * @stability experimental
 * @category layers
 * @since 0.1.0
 */
// oxlint-disable-next-line broadside/name-layers-with-layer-suffix -- Published modules name layers as effect's do, `layer` first
export const layerPlatform: Layer.Layer<
  never,
  never,
  HttpClient.HttpClient | FileSystem.FileSystem | Path.Path
> = Layer.effect(
  Assets,
  Effect.gen(function* () {
    const [Headers, HttpBody, HttpClient, HttpClientRequest] = yield* Effect.promise(() =>
      Promise.all([
        import('effect/http/Headers'),
        import('effect/http/HttpBody'),
        import('effect/http/HttpClient'),
        import('effect/http/HttpClientRequest'),
      ]),
    );
    const http = yield* HttpClient.HttpClient;
    const client = http.pipe(HttpClient.filterStatusOk);
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const remote = ({ uri, method, headers = {}, body }: AssetRequest) => {
      const contentType = Headers.fromInput(headers)['content-type'];
      return client
        .execute(
          HttpClientRequest.make(method ?? 'GET')(uri, {
            headers,
            ...(body === undefined
              ? {}
              : {
                  body:
                    typeof body === 'string'
                      ? HttpBody.text(body, contentType)
                      : HttpBody.uint8Array(body, contentType),
                }),
          }),
        )
        .pipe(
          Effect.flatMap((response) => response.arrayBuffer),
          Effect.map((buffer) => new Uint8Array(buffer)),
        );
    };
    const assets: Assets = {
      load: (request) =>
        filePath(path, request.uri).pipe(
          Effect.flatMap((file): Effect.Effect<Uint8Array, unknown> =>
            file === undefined ? remote(request) : fs.readFile(file),
          ),
          Effect.mapError((cause) => failed(request.uri, cause)),
        ),
    };
    return assets;
  }),
);

type FaceWeight = 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;

/**
 * A style's font files by weight, at least one.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type FontWeights = {
  readonly [Weight in FaceWeight]: { readonly [Key in Weight]: AssetInput } & {
    readonly [Key in FaceWeight]?: AssetInput;
  };
}[FaceWeight];

/**
 * A family's font files by style and weight. Every family has a normal
 * style.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface FontFaces {
  readonly normal: FontWeights;
  readonly italic?: FontWeights;
}

function dataUrlBytes(uri: string): Effect.Effect<Uint8Array, AssetErrorReason> {
  const [, data] = /^data:[^,]*;base64,(.*)$/su.exec(uri) ?? [];
  return data === undefined
    ? Effect.fail(new UnsupportedError({ message: 'it is not a base64 data URL' }))
    : Effect.fromResult(decodeBase64(data)).pipe(
        Effect.mapError(({ message }) => new CorruptError({ message })),
      );
}

function readFont(
  src: AssetInput,
): Effect.Effect<readonly [bytes: Uint8Array, source: AssetSource], AssetError> {
  if (src instanceof Uint8Array) {
    return Effect.succeed([src, AssetSource.Bytes()]);
  }
  const request = typeof src === 'string' ? { uri: src } : src;
  if (request.uri.startsWith('data:')) {
    const source = AssetSource.DataUrl({ prefix: dataUrlPrefix(request.uri) });
    return dataUrlBytes(request.uri).pipe(
      Effect.mapBoth({
        onSuccess: (bytes) => [bytes, source] as const,
        onFailure: (reason) => new AssetError({ source, reason }),
      }),
    );
  }
  return Assets.use((assets) => assets.load(request)).pipe(
    Effect.map((bytes) => [bytes, AssetSource.Location({ uri: request.uri })]),
  );
}

interface FaceFile extends Omit<Face, 'font'> {
  readonly family: string;
  readonly src: AssetInput;
}

const loadFace = Effect.fnUntraced(function* (
  parse: ParseFont,
  { family, style, weight, src }: FaceFile,
): Effect.fn.Return<Face, AssetError> {
  const [bytes, source] = yield* readFont(src);
  const failure = (reason: AssetErrorReason) => new AssetError({ source, reason });
  const parsed = yield* parse(bytes, family).pipe(Effect.mapError(failure));
  const font = failingWith(parsed, (cause) => failure(corruptFont(family)(cause)));
  return { font: () => font, style, weight };
});

function loadFamily(parse: ParseFont, family: string, { normal, italic }: FontFaces) {
  const loadStyle = (style: Face['style'], weights: Partial<FontWeights>) =>
    Object.entries(weights).map(([weight, src]) =>
      loadFace(parse, { family, style, weight: Number(weight), src }),
    );
  return Effect.all([...loadStyle('normal', normal), ...loadStyle('italic', italic ?? {})], {
    concurrency: 'unbounded',
  }).pipe(Effect.map((faces) => [family, faces] as const));
}

/**
 * Loads font files for the renders it is provided to.
 *
 * **Details**
 *
 * The fonts load through `Assets` each time the layer is built, so provide
 * it once, around every render that uses them. A file that can't be loaded,
 * is damaged, or isn't a single TrueType, OpenType or WOFF font fails the
 * layer with `AssetError`.
 *
 * A text uses the first family in its `fontFamily` that has each character,
 * then Helvetica. A weight a family lacks uses its nearest one. A PDF holds
 * only the characters it draws.
 *
 * **Gotchas**
 *
 * WOFF2, variable OpenType (CFF2) and bitmap fonts, such as color emoji,
 * aren't supported.
 *
 * A family named as a standard one, such as `"Helvetica"`, replaces it. A
 * style a family lacks, such as an italic, is a defect: it isn't slanted or
 * thickened from another. Two of these layers don't combine, so list every
 * font in one.
 *
 * **Example** (Text in a font file)
 *
 * ```ts
 * import { NodeServices } from "@effect/platform-node"
 * import { Pdf, PdfAssets, PdfRender } from "@broadside/pdf"
 * import { Effect, Layer } from "effect"
 * import { FetchHttpClient } from "effect/http"
 *
 * const Greeting = Pdf.template({ name: "Greeting" }).make({
 *   view: (h) =>
 *     h.document.children(
 *       h.page.children(h.text.style({ fontFamily: "Noto Sans Devanagari" }).children("नमस्ते"))
 *     )
 * })
 *
 * const Fonts = PdfAssets.layerFonts({
 *   "Noto Sans Devanagari": {
 *     normal: {
 *       400: "./fonts/NotoSansDevanagari-Regular.ttf",
 *       700: "./fonts/NotoSansDevanagari-Bold.ttf"
 *     }
 *   }
 * }).pipe(
 *   Layer.provide(PdfAssets.layerPlatform),
 *   Layer.provide([NodeServices.layer, FetchHttpClient.layer])
 * )
 *
 * const program = Effect.gen(function* () {
 *   const pdf = yield* PdfRender.render(Greeting, {})
 *   return pdf.length
 * }).pipe(Effect.provide(Fonts))
 * ```
 *
 * @stability experimental
 * @category layers
 * @since 0.1.0
 */
// oxlint-disable-next-line broadside/name-layers-with-layer-suffix -- Published modules name layers as effect's do, `layer` first
export function layerFonts(
  families: Readonly<Record<string, FontFaces>>,
): Layer.Layer<never, AssetError> {
  return Layer.effect(
    Fonts,
    Effect.gen(function* () {
      const parse = yield* fontParser;
      const loaded = yield* Effect.forEach(
        Object.entries(families),
        ([family, faces]) => loadFamily(parse, family, faces),
        { concurrency: 'unbounded' },
      );

      return fontResolver(new Map(loaded));
    }),
  );
}
