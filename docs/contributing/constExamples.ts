//Examples on const usage
//@ts-nocheck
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
