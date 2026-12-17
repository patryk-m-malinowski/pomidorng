import { registerInClient } from "#tests/util/TestUtil.js";
import { launchChromium } from "#tests/util/PlaywrightUtil";
import { assert } from "chai";
import { Browser, chromium } from "playwright";

if (Meteor.isServer && Meteor.isAppTest) {
  describe("tasks integration", async function () {
    this.timeout(20000);
    let browser: Browser;
    beforeEach(async function () {
      browser = await launchChromium();
    });

    afterEach(async function () {
      await browser.close();
    });
    it("Tasks publication blocks correct properties", async function () {
      let page = await browser.newPage(); //
      await page.goto("http://localhost:3000");
      await registerInClient(page, "user1");
      await page.evaluate("window.pomidorTestApi.tasksEditor.registerTask()");
      await page.waitForFunction(
        "window.pomidorTestApi.tasksEditor.tasks.length > 0",
      );

      let result = await page.evaluate(
        "window.pomidorTestApi.tasksEditor.tasks[0].registrationIp",
      );

      assert.isUndefined(result, "Expected registrationIp to be undefined");

      result = await page.evaluate(
        "window.pomidorTestApi.tasksEditor.tasks[0].password",
      );
      assert.isUndefined(result, "Expected password to be undefined");
    });
  });
}
