# Pomidor Development Guide

## Structure

The `imports` folder contains the main source code.
It contains the following sub-folders:

`client/` - Non UI code used in the client
`common/` - Things shared between server and client
`mso/` - Meteor Server Objects (MSO) library. May get separated into its own open source project in the future.
`srv/` - Code that runs on the server only
`ui/` - User interface code: components, and code needed directly by the components.

The `tests` folder contains the unit and integration tests. For any unit test file (in `tests/unit`), the path of that file relative to `tests/unit` must be the same as the path of the source file it's testing relative to `imports`. For example, `tests/unit/mso/MsoObject.test.ts` is for `imports/mso/MsoObject.ts`.

## Before pushing your commits

- Ensure `npm run lint` passes.

## Mandatory conventions

- Class field types must be clear to the reader. For example, this is insufficient because we don't know the type of the computed signal: `public message = computed(() => {someCode})`. This is better: `public message = computed<string>(() => {todo});`. This is fine though `public dialogsService = inject(DialogsService);`, because we know it's DialogsService.
- Class names must be PascalCase.
- Files which export a class should be named the same as the class and be named `ClassName.ts` (PascalCase). They must export the class by default.
- Files which export one function should be named `functionName.ts` (camelCase)
- Files which export more than one function/variable should use a suitable module name and be camelCase.
- Calling an async function without an await requires a preceding void e.g. `void cleanupUsers();`. This is to explicitly show that we don't intend to await it.

### let, const and var

- Use const and UPPER_SNAKE_CASE for statically-known constants, for example `const WIDTH = 600;`. This is like C++'s constexpr. If they depend on variables (i.e. non-literals), those dependencies must be known statically as well.
- Use const and camelCase for values which won't be known statically but will not change reference or experience deep changes, **via said reference** (like in const C++).
- Use `let` for everything else.
- Do not ever use `var`!
- Please read [this file](./docs/contributing/constExamples.ts) for detailed examples.

### Angular Components

- Do not use `styles` in component decorator (this is still done in some places but we are looking to change this in the future).
- For button press callbacks, they should be named `onActionNamePressed`, e.g. `onDeletePressed`.
- State the type clearly for signal properties (e.g. `readonly label: Signal<string> = computed(...)`)
- We used to use TailWind CSS for non-theme-specific properties only i.e. things that you want to stay the same regardless of the UI skin, and put the other styles into SCSS files. However, we are progressively shifting away from that now. We now define everything in Tailwind, but only define the theme colours/fonts separately. If we declare CSS classes for external styles, the block-element-modifier (BEM) convention needs to be used.
