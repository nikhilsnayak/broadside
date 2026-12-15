/**
 * Loads the images a PDF template draws: the `Assets` service, its default
 * and a layer that reads files.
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

import { owned, reasonOf } from './internal/bytes.ts';

/**
 * An image fetched by URL or path, with the options of a `fetch` request.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface ImageRequest {
  readonly uri: string;
  readonly method?: 'GET' | 'HEAD' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | undefined;
  readonly headers?: Readonly<Record<string, string>> | undefined;
  readonly body?: string | Uint8Array | undefined;
  readonly credentials?: 'omit' | 'same-origin' | 'include' | undefined;
}

/**
 * An image's source: its bytes, a `data:` URL, or a URL or path to load,
 * alone or as a request.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type ImageSource = string | Uint8Array | ImageRequest;

/**
 * Where an image that failed came from: a URL or path, bytes, or a `data:`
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
  Bytes: () => 'given as bytes',
  DataUrl: ({ prefix }) => `${prefix}…`,
});

/**
 * The image's bytes couldn't be fetched or read.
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
 * The image isn't one the renderer draws: it isn't a PNG or a JPEG, or a
 * base64 `data:` URL of one, or it uses a color model the renderer can't
 * draw.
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
 * The image claims a supported format but can't be read as one.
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
 * Why an image failed: it couldn't be loaded, its format isn't supported, or
 * it can't be read.
 *
 * @stability experimental
 * @category errors
 * @since 0.1.0
 */
export type AssetErrorReason = LoadError | UnsupportedError | CorruptError;

/**
 * An image that couldn't be loaded or decoded, with where it came from and
 * why. Recover from one reason with `Effect.catchReason`.
 *
 * **Example** (An empty file when an image can't be loaded)
 *
 * ```ts
 * import { PdfAssets, PdfRender } from "@broadside/pdf"
 * import { Effect } from "effect"
 *
 * declare const pdf: Effect.Effect<Uint8Array, PdfRender.RenderError | PdfAssets.AssetError>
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
    return `Can't load the image ${describe(this.source)}: ${this.reason.message}`;
  }
  override get cause(): unknown {
    return this.reason.cause;
  }
}

/**
 * Loads an image's bytes. Bytes and `data:` URLs don't go through it.
 *
 * @stability experimental
 * @category services
 * @since 0.1.0
 */
export interface Assets {
  readonly load: (request: ImageRequest) => Effect.Effect<Uint8Array, AssetError>;
}

const failed = (uri: string, cause: unknown) =>
  new AssetError({
    source: AssetSource.Location({ uri }),
    reason: new LoadError({ message: reasonOf(cause), cause }),
  });

const fetched: Assets = {
  load: ({ uri, method, headers, body, credentials }) =>
    /^https?:/i.test(uri)
      ? Effect.tryPromise({
          try: async (signal) => {
            const response = await fetch(uri, {
              method: method ?? 'GET',
              ...(headers === undefined ? {} : { headers }),
              ...(body === undefined
                ? {}
                : { body: typeof body === 'string' ? body : owned(body) }),
              ...(credentials === undefined ? {} : { credentials }),
              signal,
            });
            if (!response.ok) {
              throw new Error(`the server answered ${response.status}`);
            }
            return new Uint8Array(await response.arrayBuffer());
          },
          catch: (cause) => failed(uri, cause),
        })
      : Effect.fail(
          new AssetError({
            source: AssetSource.Location({ uri }),
            reason: new LoadError({
              message:
                'the default PdfAssets loads http and https URLs; provide PdfAssets.layerPlatform to read files',
            }),
          }),
        ),
};

/**
 * The service that loads images. Its default fetches `http:` and `https:`
 * URLs with the global `fetch`, and fails on anything else.
 *
 * **Details**
 *
 * Replace it with a layer, as `layerPlatform` does, to read files or to
 * load images some other way.
 *
 * @stability experimental
 * @category references
 * @since 0.1.0
 */
export const Assets: Context.Reference<Assets> = Context.Reference<Assets>(
  '@broadside/pdf/PdfAssets/Assets',
  { defaultValue: () => fetched },
);

const scheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/;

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
export const layerPlatform: Layer.Layer<
  never,
  never,
  HttpClient.HttpClient | FileSystem.FileSystem | Path.Path
> = Layer.effect(
  Assets,
  Effect.gen(function* () {
    const [HttpBody, HttpClient, HttpClientRequest] = yield* Effect.promise(() =>
      Promise.all([
        import('effect/http/HttpBody'),
        import('effect/http/HttpClient'),
        import('effect/http/HttpClientRequest'),
      ]),
    );
    const http = yield* HttpClient.HttpClient;
    const client = HttpClient.filterStatusOk(http);
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const local = (uri: string): Effect.Effect<string | undefined, unknown> => {
      const url = URL.canParse(uri) ? new URL(uri) : undefined;
      if (url !== undefined) {
        return url.protocol === 'file:' && !url.username && !url.password && !url.host
          ? path.fromFileUrl(url)
          : Effect.undefined;
      }
      return Effect.succeed(uri === '' || scheme.test(uri) ? undefined : path.resolve(uri));
    };
    const remote = ({ uri, method, headers, body }: ImageRequest) =>
      client
        .execute(
          HttpClientRequest.make(method ?? 'GET')(uri, {
            ...(headers === undefined ? {} : { headers }),
            ...(body === undefined
              ? {}
              : {
                  body: typeof body === 'string' ? HttpBody.text(body) : HttpBody.uint8Array(body),
                }),
          }),
        )
        .pipe(
          Effect.flatMap((response) => response.arrayBuffer),
          Effect.map((buffer) => new Uint8Array(buffer)),
        );
    const assets: Assets = {
      load: (request) =>
        local(request.uri).pipe(
          Effect.flatMap((file): Effect.Effect<Uint8Array, unknown> =>
            file === undefined ? remote(request) : fs.readFile(file),
          ),
          Effect.mapError((cause) => failed(request.uri, cause)),
        ),
    };
    return assets;
  }),
);
