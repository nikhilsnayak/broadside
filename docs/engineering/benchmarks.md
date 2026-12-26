# Benchmarks

Owns how Broadside's performance is compared with the projects it ports. The commands, the method's
details and the results are in the benchmarks package's README.

- **Fair comparisons.**
  - React runs in production mode, in every process.
  - Broadside is loaded from its published `dist`, and every dependency from its installed
    package, unbundled, as an app loads them. Only the entries and the example sources are
    bundled.
  - Each pair renders the same document, and an example's twin never loads `effect` at runtime:
    shared data the twins use lives apart from the Schemas.
  - Cold start is the time a package adds to an app that already loads effect/ui, its peer
    dependency: a process that imports `effect/Effect`, `effect/Schema` and `effect/ui/Component`
    and runs one effect is subtracted round by round. The total is published beside it.
  - Bundle size counts the chunks a render loads, not lazy chunks it never loads, such as
    react-email's prettier for `pretty: true`.
  - Every time is measured in fresh processes, interleaved between the libraries, and reported
    as a median with its interquartile range. Broadside loses a measure when its median is above
    the original's, and wins it only when its range lies wholly below the original's. Otherwise it
    ties.
- **When to run.** On demand, on a quiet machine: the runner waits for the load average to fall
  below 2, and a run whose load rose above 3 changes nothing. CI only type-checks and lints the
  package. The runner writes `results.json` and generates the README's results from it, naming
  the machine, Node version, date and load; nobody edits them by hand.
- The projects compared are dev dependencies of the benchmarks and example packages only, pinned in
  the workspace catalog.
