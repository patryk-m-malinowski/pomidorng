---
name: angular-components
description: Convention on how to write Angular components
---

- Use TailWind CSS for non theme specific properties (things that you want to stay the same regardless of the UI skin).
  These include, but are not limited to:
  - flex and its properties
  - width/height
  - padding

- Do not use `styles` in component decorator.
- For button press callbacks, they should be named `onActionNamePressed`, e.g. `onDeletePressed`.
- State the type clearly for computed signal properties (e.g. `readonly label: Signal<string> = computed(...)`)
