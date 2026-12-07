# Code layout and naming

These rules apply to the app packages: contracts, client-runtime, backend and web. The library
package, `packages/email`, follows [Library package](#library-package) instead. When a rule and the
code disagree, fix one of them in the same change.

## Terms

- **Module**: one domain, such as `Todo`. A domain has its own data, rules and errors. A module
  lives in `src/modules/<Domain>/` and has the same name in every package.
- **Feature**: something a person sees and uses, such as adding a todo. A feature has no folder. An
  entry point builds it from the pieces of one or more modules.
- **Entry point**: a file directly in `src/`, or `Backend.ts`. Only entry points compose pieces from
  several modules.
- **Unit**: a piece that runs and needs layers: a web component with Commands or Queries, an RPC
  handlers layer, an RPC middleware layer.
- **Domain layer**: a layer a module defines, such as a Command, a Query, a service or a handlers
  layer.
- **Platform layer**: a layer that knows no domain, such as the HTTP client, the RPC client and
  server, the router, secure random, the SQL client, serialization.

## Folders

```
src/
  <EntryPoint>.ts              composes modules and provides platform layers
  lib/                         infrastructure that knows no domain
  modules/<Domain>/            everything this package does for one domain
```

- A module holds all of its package's code for its domain, pages included.
- Put a file in `lib/` only if it would make sense in an app with different domains.
- An entry point or wiring file holds only its own composition. Code that knows no domain and that
  other files import goes in `lib/`: `RequestError` and the request policy live in client-runtime's
  `lib/rpc/`, not in `AppRpcClient.ts`, and the D1 database and its SQL client live in backend's
  `lib/db/D1Db.ts`.
- Contracts splits `lib/` by role, as it splits a module: `Errors.ts`, `Middleware.ts`. The other
  packages group `lib/` by concern once it has more than one file (`lib/db/`, `lib/rpc/`).
- Name each file after its job (`Rpcs.ts`, `Handlers.ts`, `Queries.ts`) or its main export
  (`TodoService.ts`, `TodoPage.ts`, `TodoPageLogic.ts`).
- Put each test beside its file, under the same name: `TodoPage.test.ts` tests `TodoPage.ts`. There
  is no `tests/` folder.
- Client test data for a domain lives in client-runtime's `modules/<Domain>/Fixtures.ts`, and web
  tests import it. Backend tests keep their data in the test file.

## Packages

```
packages/contracts/src/
  AppRpcs.ts                   every module's RPC group, the app middleware, serialization
  lib/
    Errors.ts                  errors any RPC can fail with (InternalServerError)
    Middleware.ts              RPC middleware for every group (RpcDefectBoundaryMiddleware)
  modules/<Domain>/
    Schemas.ts                 ids and data shapes: schemas, brands and their types
    Rules.ts                   pure rules both sides must agree on
    Errors.ts                  tagged errors, and each RPC's error union
    Rpcs.ts                    <Domain>Rpcs
    Middleware.ts              RPC middleware the domain defines, and the services it provides

apps/backend/
  Backend.ts                   entry point: the backend Worker, its logging and telemetry
  src/
    AppLayer.ts                entry point: RPC server, middleware, SQL client
    lib/                       db/ (the D1 database, its SQL client, migrations), rpc/
    modules/<Domain>/
      <Domain>Service.ts       the domain's data access and rules over the SQL client
      Handlers.ts              <Domain>HandlersLayer for <Domain>Rpcs
      <Name>Middleware.ts      <Name>MiddlewareLayer for a contracts middleware

packages/infra/src/
  Compatibility.ts             the Workers compatibility date every Worker shares
  RpcForwarder.ts              each client website's Worker: forwards /rpc to the backend binding

packages/client-runtime/src/
  AppRpcClient.ts              the RPC client
  AppRpcTestClient.ts          an in-memory RPC client for tests
  lib/                         rpc/ (request errors and request policy), other helpers that know no domain
  modules/<Domain>/
    Queries.ts                 Query services, shared by every component that reads or writes them
    Format.ts                  how the domain's values read on screen
    <Component>Logic.ts        one component's logic and Commands
    Fixtures.ts

apps/web/
  src/
    Main.ts                    entry point: mounts App, provides platform layers
    App.ts                     entry point and composition root: routes to pages, app-wide services
    Routes.ts                  AppRoute
    theme/                     design tokens and shared styles
    modules/<Domain>/
      <Component>.ts           a component: the view for <Component>Logic, or a stateless one
      <Command>.ts             the web implementation of a host Command
```

Create a file only when the module has that job. For example, `Todo` has no `Rules.ts`,
`Middleware.ts` or `Format.ts`.

SQL migrations stay in `apps/backend/src/lib/db/migrations/`, because D1 applies one folder of
migrations for the whole database.

## Dependencies

- Contracts imports no workspace package. Backend, client-runtime and infra import contracts. Web
  imports client-runtime and contracts. Backend imports infra. Web and backend never import each
  other, and web never imports infra.
- `alchemy.run.ts` is the one stack: it imports the backend Worker, which has no public URL, and
  declares each client website, which binds it as `BACKEND` and runs infra's `RpcForwarder.ts`.
  The forwarder sends `/rpc` to that binding, so every client calls the backend on its own origin.
- A module may import `lib/`; `lib/` never imports a module.
- There are no barrel files (`index.ts`). Every import names the file that defines what it imports,
  so a reader sees where each name comes from and an import never pulls in a whole module.
- A module imports another module's files only when its own domain depends on the other one.
- A module never imports an entry point, except for app wiring in client-runtime and web:
  `AppRpcClient.ts` and `Routes.ts`.

## Layers

**A unit provides the domain layers it uses, in the file that defines it. Entry points compose units
and provide only platform layers.**

| Package        | Where domain layers are provided                                                                                                                      | What entry points provide                                                                                           |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| contracts      | Defines no layers.                                                                                                                                    | none                                                                                                                |
| client-runtime | Defines them: each `<Component>Logic.ts` exports `<Component>Layer`, which merges the layers of its Commands and Queries. It provides nothing itself. | none                                                                                                                |
| web            | Each component with Commands or Queries, with `Component.provide`: its `<Component>Layer`, and the web implementation of any host Command it runs.    | `Main.ts`: router, HTTP client, RPC client. `App.ts`: stateful app-wide services.                                   |
| backend        | `Handlers.ts` and middleware files close over any domain service they use with `Layer.provide`.                                                       | `AppLayer.ts`: RPC server and protocol, serialization, SQL client, secure random. `Backend.ts`: logging, telemetry. |

- A component exports one name: the provided component. There is no bare twin such as
  `TodoPageNoDeps`.
- Tests use the provided component. A Story or Scene answers Commands and Queries itself, so it
  never builds the component's layers.
- A Scene shows a child component as a leaf: its own view doesn't run. Each component has its own
  test, and a parent's test checks only the markup it draws itself and the slot content it passes.
- Stateful app-wide services, such as a toaster, are provided by `App.ts`, the root component that
  owns their lifetime.
- On the web, this is what makes code splitting possible. A page loaded with `Component.lazy`
  carries its layers into its own chunk only if the page provides them. A static import of the page
  or its layers from an entry point pulls them back into the entry chunk.
- On the backend, chunking doesn't matter. The same rule still holds there, so the whole repository
  works one way.

## Components and Commands

- Every piece of markup is a component or sits inline in its component's view. There are no view
  functions that take `h` and return markup. Pure helpers that compute values are fine.
- A component owns the state and Commands it uses: `TodoForm` owns the title field and
  `CreateTodo`, and `TodoPage` only lays out the form and the list.
- A component with state or Commands has a `<Component>Logic.ts` in client-runtime. A stateless
  component is defined in web with `Html.component`, an empty `model` and a `Schema.Never` message,
  and reads `h.props`.
- A page is the layout for its module: it draws the frame shared by every state and renders the
  component for the current state inside it, as a Next.js `layout` wraps its `children`.
- A parent that narrows a union passes the narrowed part to its children as a prop. Children never
  narrow it again from the whole value.
- Pure helpers shared by several components of a module live in a client-runtime file named after
  their subject (`Format.ts`).
- A rule the backend enforces and the client must reproduce lives in contracts'
  `modules/<Domain>/Rules.ts`: if it changed on one side only, the two would disagree about the
  domain. A helper only the client needs stays in client-runtime, and one only the backend needs
  stays in the backend. `Rules.ts` imports `Schemas.ts`, never the reverse.
- `<Component>Logic.ts` holds the component's Model, Message and Events schemas, its Commands, the
  pure helpers its view needs, `.logic()` and `<Component>Layer`.
- A Command lives in the logic file of the component that runs it and returns that component's
  messages. If two components need the same write, each keeps its own Command over the same RPC.
- A host Command is declared in client-runtime but needs the host to run, such as one that writes to
  the clipboard. It is declared in the logic file of the component that runs it and implemented in a
  web file of the same module named after the Command, and that component provides the
  implementation.
- Queries live in `Queries.ts`. A Query's cache is shared by every component that reads or writes
  it, so no single component owns it.

## Naming

- One name per concept. A domain's name means the whole domain. Only the module, its main schema,
  its RPC group and its route use it bare (`Todo`, `TodoRpcs`, `AppRoute.Todo`); its parts get their
  own words (`TodoTitle`, `TodoStatus`).
- Schemas: `<Component>Model`, `<Component>Message`, `<Component>Events`.
- Messages state what happened, in the past tense: `UpdatedTitle`, `RequestedCreate`,
  `SucceededCreate`, `FailedCreate`. A user's request is `Requested<Action>` and its outcome
  `Succeeded<Action>` or `Failed<Action>`, with the same `<Action>`. While it runs, the status is
  `Busy`.
- A message's `<Action>` is the verb alone (`Create`, `SetStatus`, `Delete`): a component's messages
  already belong to its domain. The Command it runs carries the domain (`CreateTodo`).
- Command and Query keys: `<Domain>/<Name>`, with the class named `<Name>` (`Todo/CreateTodo`).
- Layers: `<Thing>Layer` (`TodoPageLayer`, `TodoHandlersLayer`,
  `RpcDefectBoundaryMiddlewareLayer`). A service class exposes its layer as a static `layer`, or
  `layer<Variant>` when it has several (`AppRpcClient.layerHttp`).
- RPCs: `<Domain>.<Verb>` (`Todo.SetStatus`). An RPC that can fail in more than one way names its
  error union `<Action>Error` (`SetTodoStatusError`). Client failure unions add `RequestError`:
  `<Action>Failure` (`SetTodoStatusFailure`).

## Package imports

- `package.json` `imports` maps only folders that other folders of the same package import:
  `#lib/*`, `#modules/*`, `#theme/*`. Map a folder only in packages that have it.
- There is no alias for `src/` itself. Imports within a folder are relative, and so are imports of
  entry-point and wiring files (`../../AppRpcClient.ts`).
- A package's `exports` expose only what other packages import: `./modules/*` and `./lib/*` as files
  without the `.ts` (`"./modules/*": "./src/modules/*.ts"`), and entry points by name (`./AppRpcs`,
  `./AppRpcClient`, `./AppRpcTestClient`). Other packages import the exact file:
  `@cave-stack/contracts/modules/Todo/Schemas`.

## Library package

`packages/email` publishes `effect-ui-email`: an effect/ui element vocabulary for email, with
react-email's components rebuilt on it. effect/ui decides how the library is built and named;
react-email decides what the email words mean and what the output is. Each change follows a
vendored precedent and names it:

| Precedent                          | Vendored at                                               |
| ---------------------------------- | --------------------------------------------------------- |
| A vocabulary, its head and server  | `vendor/effect/packages/effect/src/ui/html/`              |
| A vocabulary outside HTML          | `vendor/effect/packages/ui/opentui/src/OpenTui.ts`        |
| A vocabulary that ships a kit      | `vendor/effect/packages/ui/native/src/kit/`               |
| A kit component as a view function | `vendor/effect/packages/effect/src/ui/kit/Button.ts`      |
| Email components and their output  | `vendor/react-email/packages/react-email/src/components/` |

### Modules

```
packages/email/src/
  index.ts                     the package entry: Email, EmailHead, EmailRender
  Email.ts                     the vocabulary: tags on h, element builders, Host, component
  EmailHead.ts                 head entries and the fold that merges them
  EmailRender.ts               render and RenderError
  kit/index.ts                 the kit entry
  kit/<Name>.ts                one react-email component
  internal/                    the serializer and what it needs; never exported
packages/email/test/
  <Module>.test.ts             the tests of one module, as effect's packages keep them
```

- `Email.ts` holds the vocabulary only. Every other module is `Email<Concern>.ts`, as `Html` has
  `HtmlHead` and `HtmlServer`, and `OpenTui` has `OpenTuiHost`.
- `exports` follow opentui's and native's: `./package.json`, `.`, `./*` for each module, `./kit`
  and `./kit/*`. `./internal/*`, `./kit/internal/*`, `./index` and `./*/index` map to `null`.
- Tests live in `test/`, not beside their file, as in effect's packages.
- A library needs an entry, so the app rule against barrel files doesn't apply here. `index.ts`
  exports each module as a namespace. `kit/index.ts` exports each component with `export *`, in
  alphabetical order, because a namespace isn't callable. Native's kit does the same.
- The library has no third-party runtime dependencies, as effect/ui has none.

### Names

- `Email.ts` uses Html's names: `Host`, `Elements`, `H<Msg>`, `Tags`, `Element`, `VoidElement`,
  `Style`, `containerTags`, `voidTags`, `name`, `tags`, `vocabulary` and `component`. It has no
  `ref`, because an email is never mounted.
- `EmailHead.ts` uses HtmlHead's names for what both have: `Entry`, `style`, `meta`, `lang`, `dir`,
  `merge` and `head`. `preview` and `font` are react-email's.
- Kit components, their props and the `<Name>Props` types keep react-email's names. So do `render`
  and its `pretty` and `plainText` options.
- A function takes effect/ui's argument order: the component, its props, then options, as
  `Renderer.prerender` does.

### Kit components

- A kit component is a CapitalCase view function, `(h, options)`. `options` is `{ props, element? }`,
  as in effect/ui's kit `Button`. It types `h` by the tags it uses.
- It returns the builder, so the caller chains `style`, `attr` and `children` on it. What depends on
  the caller's chain, such as styles derived from padding, is written in `forward`.
- The kit has no stateful components.

### Output

- The HTML is byte-for-byte what react-email renders, without React's `<!--$-->` and `<!--/$-->`
  markers. Tests port react-email's spec snapshots as their expected output.
- `Email.Style` accepts the CSS properties Gmail supports, partly or fully, in caniemail.com's latest
  results, with their longhands, plus `Webkit*`, `Moz*`, `ms*` and `mso*` keys. A property is added
  or removed only on caniemail's evidence.
- An email has one `<title>`: the `Head.title`, else the preview when its `useTitleTag` is on.
  react-email writes a second one when an email has both.
- The other difference is a safety rule taken from `Html`: an `href` or `src` holding a `javascript:`
  or `vbscript:` URL is omitted.
- `render` never renders a fallback. Any failure, or a head conflict no ancestor settles, fails it
  with `RenderError`.

### Documentation

- Every public export has JSDoc in effect/ui's form: a summary, then `**Details**`, `**Example**`
  and `**Gotchas**` sections as needed, and `@stability experimental`, `@category` and `@since`.
  `@since` is this package's version, starting at `0.1.0`.
- There are no other comments, in internal code either.
- Code ported from react-email or from Effect credits its project, under its MIT license, in the
  package `README.md`.
