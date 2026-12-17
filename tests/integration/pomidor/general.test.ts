import { launchChromium } from "#tests/util/PlaywrightUtil";
import { assert, expect } from "chai";
import { Browser, BrowserContext, Page } from "playwright";
import { REQUEST_TIMEOUT } from "../../../imports/client/PendingRequestsService";
import { registerInClient } from "../../util/TestUtil";

if (Meteor.isServer && Meteor.isAppTest) {
  describe("Pomidor General Integration Tests", async function () {
    let browser: Browser;
    let page: Page;
    let context: BrowserContext;
    this.timeout(20000);
    beforeEach(async function () {
      browser = await launchChromium();
      page = await browser.newPage();
      await page.goto("http://localhost:3000");

      context = page.context();
      await registerInClient(page, "user1");
    });
    afterEach(async function () {
      await context.close();
      await browser.close();
    });
    it("Offline dialog appears when we go offline and there is a pending method call", async function () {
      await page.evaluate("window.pomidorTestApi.tasksEditor.registerTask()");

      //Try it twice to ensure the offline dialog appears consistently
      for (let i = 0; i < 2; i++) {
        await context.setOffline(true);
        const startedAt = Date.now();
        await page.evaluate(
          `window.pomidorTestApi.tasksEditor.tasks[0].description = 'Test description${i}'`,
        );

        await page.waitForSelector("[data-testid='pomidor-offline-dlg-msg']");
        const TOLERANCE = 1000; // 1s tolerance for the expected time range
        const min = REQUEST_TIMEOUT - TOLERANCE;
        const max = REQUEST_TIMEOUT + TOLERANCE;
        const elapsed = Date.now() - startedAt;
        if (elapsed < min || elapsed > max) {
          throw new Error(
            `pomidor-offline-dlg appeared after ${elapsed}ms; expected ${min}–${max}ms`,
          );
        }
        await context.setOffline(false);

        await page.waitForSelector("[data-testid='pomidor-offline-dlg-msg']", {
          state: "detached",
        });
      }
    });

    describe("Confirmation dialog", function () {
      for (const buttonName of ["yes", "no"]) {
        it(`Confirmation dialog test - ${buttonName} button`, async function () {
          await page.evaluate(async () => {
            const api = window.pomidorTestApi.commonDialogs;
            api.promise = api.service.showConfirmation("Title", "Message");
          });

          await page
            .locator(`button[data-button-name='${buttonName}']`)
            .click();

          const result = await page.evaluate(
            () => window.pomidorTestApi.commonDialogs.promise,
          );
          await page.waitForSelector(
            `button[data-button-name='${buttonName}']`,
            {
              state: "detached",
            },
          );
          assert.strictEqual(result, buttonName === "yes");
        });
      }

      it("Escape button settles the promise", async function () {
        await page.evaluate(async () => {
          const api = window.pomidorTestApi.commonDialogs;
          api.promise = api.service.showConfirmation("Title", "Message");
        });

        await page.keyboard.press("Escape");

        const result = await page.evaluate(
          () => window.pomidorTestApi.commonDialogs.promise,
        );
        assert.strictEqual(result, false);
      });
    });

    describe("Global error dialog", function () {
      it("Dialog appears during unhandled exception rejection", async function () {
        await page.evaluate(() => {
          setTimeout(() => {
            throw new Error("Aw snap!");
          }, 10);
        });

        await page.waitForSelector(".pomidor-global-error-dlg__msg");
        await page.waitForFunction("window.pomidorGlobalError !== undefined");
      });

      it("Dialog appears during unhandled promise rejection", async function () {
        await page.evaluate(() => {
          setTimeout(() => Promise.reject(new Error("Aw crap!")), 10);
        });

        await page.waitForSelector(".pomidor-global-error-dlg__msg");
        await page.waitForFunction("window.pomidorGlobalError !== undefined");
      });
      it("Dialog shows the error message", async function () {
        await page.evaluate(() => {
          setTimeout(() => {
            throw new Error("Aw snap!");
          }, 10);
        });

        await page.waitForSelector(".pomidor-global-error-dlg__msg");
        const errorDetail = await page
          .locator("textarea[data-testid='error-detail']")
          .inputValue();
        expect(errorDetail).to.include("Aw snap!");
      });
    });
  });
}
