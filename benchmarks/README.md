# Benchmarks

Broadside beside react-email and react-pdf, on the documents in [examples](../examples): how fast
a render is once loaded, how long a fresh process takes to import and render once, and how large a
browser bundle is. The rules that keep them fair are in
[Benchmarks](../docs/engineering/benchmarks.md).

```sh
pnpm --filter @broadside/email --filter @broadside/pdf run build
pnpm --filter @broadside/benchmarks bench
```

`bench` builds the entries and measures the bundles, waits for the load average to fall below 2,
times the renders and prints the report. When the load stayed at or below 3 while timing, it writes
`results.json` and the results below.

- **Warm render**: a fresh Node process per sample renders a document to warm up, at least 20
  times and for at least a second, then 50 times more, and reports their median. 15 processes per
  library, interleaved, each round starting with the other library.
- **Cold start**: a fresh Node process imports an entry and renders once. 21 rounds, interleaved.
  Broadside's cost is what it adds, round by round, to a process that loads only
  `effect/Effect`, `effect/Schema` and `effect/ui/Component`, which an effect/ui app loads anyway.
  The email entries render `receipt`, the PDF entries `quick-start`.
- **Bundle size**: each cold-start entry bundled for the browser, minified, with every dependency,
  counting only the chunks a render loads: react-email's prettier, and `@broadside/pdf`'s
  `effect/http`, fontkit and currency symbol chunks, load only when asked for.

Times are medians, with the interquartile range in the details. Broadside is slower when its median
is above the original's, faster when its range lies wholly below the original's, and otherwise
ties.

## Results

<!-- results -->

None recorded yet: they need a run on a quiet machine.

<!-- /results -->
