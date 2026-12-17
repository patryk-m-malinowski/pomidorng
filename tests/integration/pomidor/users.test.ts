import { assert } from "chai";
import { Browser, chromium } from "playwright";
import { registerInClient, waitUntil } from "../../TestUtil";
import { pomidorUsers } from "#pomidor/db/users/PomidorUsers";
import * as sinon from "sinon";
import "#pomidor/api/users/usersMethods";
import { launchChromium } from "#tests/util/PlaywrightUtil";
import { ServerPojo } from "#pomidor/common/mso/ObjectsPool.js";

if (Meteor.isServer && Meteor.isAppTest) {
  describe("Users integration tests", function () {
    let browser: Browser;
    let sandbox: sinon.SinonSandbox;
    let updateSpy: sinon.SinonSpy;
    this.timeout(20000);

    beforeEach(async function () {
      browser = await launchChromium();
      sandbox = sinon.createSandbox();
      updateSpy = sandbox.spy(
        (Meteor as any).server.method_handlers,
        "pomidor.users.PomidorUser.update",
      );
    });

    afterEach(async function () {
      await browser.close();
      sandbox.restore();
    });

    describe("lastLogin", function () {
      it("requirement: lastLogin set when user registered", async function () {
        const page = await browser.newPage();
        await page.goto("http://localhost:3000");
        await registerInClient(page, "user1");
        //
        let user: ServerPojo | undefined;
        await waitUntil(async () => {
          user = await pomidorUsers.findOneAsync({ username: "user1" });
          return user && user.lastLogin;
        });

        assert.ok(user);
        assert.ok(user.lastLogin, "lastLogin should be set initially");
        const firstLogin = user.lastLogin.getTime();
        assert.isAbove(firstLogin, Date.now() - 500, "lastLogin should be set");
        await page.reload();
        await waitUntil(async () => {
          const refreshedUser = await pomidorUsers.findOneAsync({
            username: "user1",
          });
          assert.isOk(refreshedUser);
          return (
            refreshedUser.lastLogin &&
            refreshedUser.lastLogin.getTime() > firstLogin
          );
        });
      });
    });

    it("requirement: error message is shown when account limit reached", async function () {
      let page = await browser.newPage();
      await page.goto("http://localhost:3000");
      await page.getByTestId("create-account-button").click();
      await page.locator("[name='username']").fill("usr1");
      await page.locator("input[name='password']").fill("password");
      await page.locator("input[name='confirmPassword']").fill("password");
      await page.locator("[name='acceptTerms']").click();

      sandbox
        .stub(
          (Meteor as any).server.method_handlers,
          "pomidor.users.PomidorUser.insert",
        )
        .resolves({ error: "account-limit-reached" });

      await page.getByTestId("btn-register").click();

      await page.waitForSelector("[data-testid='error-account-limit']");
    });
    it("ensure pomidor.users.PomidorUser.update is called when we change its admin property", async function () {
      const page = await browser.newPage();
      await page.goto("http://localhost:3000");
      await registerInClient(page, "user1");
      await page.evaluate(
        "window.pomidorTestApi.users.getCurrentUser().isAdmin = true",
      );
      const user = await pomidorUsers.findOneAsync({ username: "user1" });
      assert.ok(user);
      await waitUntil(
        async () => updateSpy.calledOnceWith(user._id, "isAdmin", true), //
      );
    });
  });
}
