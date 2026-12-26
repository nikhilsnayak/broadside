import { tester } from '#lib/tester.ts';

import { noRenamedEffectImports } from './no-renamed-effect-imports.ts';

tester.run('no-renamed-effect-imports', noRenamedEffectImports, {
  valid: [
    "import { Array } from 'effect';",
    "import { Command } from 'effect/ui';",
    "import { Array as A } from 'other';",
    "import * as Effect from 'effect/Effect';",
    "import * as Component from 'effect/ui/Component';",
    "import * as Http from 'effect/http';",
    "import * as Eff from 'other/Effect';",
  ],
  invalid: [
    "import { Array as Arr } from 'effect';",
    "import { Effect as E } from 'effect';",
    "import { Command as UiCommand } from 'effect/ui';",
    "import * as Eff from 'effect/Effect';",
    "import * as UiCommand from 'effect/ui/Command';",
  ].map((code) => ({ code, errors: [{ messageId: 'keepName' }] })),
});
