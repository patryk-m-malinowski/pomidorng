export const testOptions = {
  headful: process.env.TESTS_HEADFUL === "1",
  disableTimeout: process.env.TESTS_DISABLE_TIMEOUTS === "1",
};
