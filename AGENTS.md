# Pomidor Project

## Structure

The imports folder contains the main source code.
It contains the following sub-folders:

client/ - Non UI code used in the client
common/ - Things shared between server and client
mso/ - Meteor Server Objects library. May get separated into its own open source project in the future.
srv/ - Code that runs on the server only
ui/ - User interface code: components and code needed directly by the components.

The `tests` folder contains the unit, integration and end-to-end tests.

## Mandatory conventions

- No `.js` suffix when `import`ing a TypeScript file.
- Class names capitalized (as usual)
- Files which export a class should be named the same as the class and be named ClassName.ts (capitalized)
- Files which export one function should be named functionName.ts (lowercase)
- Files which export more than one function/variable should use a suitable module name and be lowercase.

### let and const and var

- Use const and UPPER_SNAKE_CASE for statically-known constants, for example `const WIDTH = 600;`. This is like C++'s constexpr. If they depend on variables (i.e. non-literals), those dependencies must be known statically as well.
- Use const and camelCase for values which won't be known statically but will not change reference or experience deep changes, **via said reference** (like in const C++).
- Use `let` for everything else.
- Do not ever use `var`!

Examples:

```js
const RESOLUTION = "1920X1080"; //GOOD
const RESOLUTION = `${WIDTH}x${HEIGHT}`; //GOOD

function f2() {
  const contents = fs.readFileSync(file);
  const UPPER = contents.toUpperCase(); //BAD because contents is not statically-determined; it comes from a file
}

//GOOD, because we are reading and not modifying foo
function f1() {
  const foo = getFoo();
  console.log(foo.name);
}

//GOOD
function f1() {
  const foo = getFoo();
  checkData(foo); //Assume checkdata does not modify the object
}

//BAD, because we modify foo
function f1() {
  const foo = getFoo();
  foo.name = "John";
}

//BAD, because this object updates from server, which may change its data
function f1() {
  const foo = getFoo();
  foo.updateFromServer(); //assume updateFromServer may update this object
}
```

### Access modifiers

- TypeScript access modifiers (public/private/protected) are mandatory, because it's important that the programmer thinks about these things consciously.
-
