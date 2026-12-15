## Mandatory conventions

- No `.js` suffix when `import`ing a TypeScript file.

## let and const and var

- Use const and UPPER_SNAKE_CASE for statically-known constants, for example `const WIDTH = 600;`. This is like C++'s constexpr. If they depend on variables (i.e. non-literals), those dependencies must be known statically as well.
- Use const and camelCase for values which won't be known statically but will not change reference or deep changes (like in const C++).
- Use `let` for everything else.
- Do not ever use `var`!
