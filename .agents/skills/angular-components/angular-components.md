---
name: angular-components
description: Convention on how to write Angular components
---

- Do not use `styles` in component decorator.
- For button press callbacks, they should be named `onActionNamePressed`, e.g. `onDeletePressed`.
- State the type clearly for signal properties (e.g. `readonly label: Signal<string> = computed(...)`)
- We used to use TailWind CSS for non-theme-specific properties only (things that you want to stay the same regardless of the UI skin) and put the other stuff into SCSS files. Howerver, we are progressively shifting away from that now. We now define everything in CSS, but define the theme colours/fonts separately.
