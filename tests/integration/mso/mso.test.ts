import { launchChromium } from "#tests/util/PlaywrightUtil";
import { assert } from "chai";
import { Browser, BrowserContext, Page } from "playwright";
import { registerInClient } from "../../util/TestUtil";

if (Meteor.isServer && Meteor.isAppTest) {
  describe("mso integration", function () {
    this.timeout(20 * 1000);
    let browser: Browser;
    let contexts: BrowserContext[] = [];
    /**
     * Initializes multiple clients simultaneously
     * @param count The number of clients to initialize
     * @returns An array of initialized Page instances representing the clients.
     * The pages are both logged in with a user and ready to use with MSO objects.
     */
    const initClients = async (count: number): Promise<Page[]> => {
      const promises: Promise<any>[] = [];

      const createClient = async (i: number) => {
        const context = await browser.newContext();
        contexts.push(context);
        const page = await context.newPage();
        await page.goto("http://localhost:3000");
        await registerInClient(page, `user${i}`);
        return page;
      };

      for (let i = 0; i < count; i++) {
        promises.push(createClient(i));
      }

      const pages = await Promise.all(promises);
      return pages;
    };

    beforeEach(async function () {
      browser = await launchChromium();
    });

    afterEach(async function () {
      await Promise.all(contexts.map((context) => context.close()));
      contexts = [];
      await browser.close();
    });

    it("Object registered on client should persist after refresh", async function () {
      const [page] = await initClients(1);

      // Register a task via the API
      await page.evaluate("window.msoTestApi.tasksEditor.registerTask()");

      // Refresh the page
      await page.reload();

      await page.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks.length === 1",
      );

      const title = await page.evaluate(
        "window.msoTestApi.tasksEditor.tasks[0].title",
      );
      assert.equal(title, "Test Task");
    });

    it("Object registered on one client must appear on another client", async function () {
      const [page1, page2] = await initClients(2);
      console.log(`Initialized clients for test`);

      // Register a task on page1
      await page1.evaluate("window.msoTestApi.tasksEditor.registerTask()");

      // Wait for the task to appear on page2
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks.length === 1",
      );
      const tasksOnPage2: any[] = await page2.evaluate(
        "window.msoTestApi.tasksEditor.getTasksSerialized()",
      );
      assert.equal(tasksOnPage2.length, 1);
      assert.equal(tasksOnPage2[0].title, "Test Task");
    });

    it("Property change on one client must be reflected on another client", async function () {
      const [page1, page2] = await initClients(2);

      await page1.evaluate("window.msoTestApi.tasksEditor.registerTask()");
      // Wait for the task to appear on page2
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks.length === 1",
      );

      await page1.evaluate(
        "window.msoTestApi.tasksEditor.tasks[0].title = 'Updated Task'",
      );
      // Wait for the property change to be reflected on page2
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks[0].title === 'Updated Task'",
      );
    });

    it("If two clients change a different property, the changes must cross propagate", async function () {
      const [page1, page2] = await initClients(2);

      await page1.evaluate("window.msoTestApi.tasksEditor.registerTask()");
      // Wait for the task to appear on page2
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks.length === 1",
      );

      //Update title on page1 and description on page2
      await page1.evaluate(
        "window.msoTestApi.tasksEditor.tasks[0].title = 'Updated Task'",
      );
      await page2.evaluate(
        "window.msoTestApi.tasksEditor.tasks[0].description = 'Updated Description'",
      );

      await page1.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks[0].title === 'Updated Task'",
      );
      await page1.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks[0].description === 'Updated Description'",
      );
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks[0].title === 'Updated Task'",
      );
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks[0].description === 'Updated Description'",
      );

      // Verify that values remain stable after propagation
      await new Promise((resolve) => setTimeout(resolve, 2000));

      assert.isTrue(
        await page1.evaluate(
          "window.msoTestApi.tasksEditor.tasks[0].title === 'Updated Task'",
        ),
      );
      assert.isTrue(
        await page1.evaluate(
          "window.msoTestApi.tasksEditor.tasks[0].description === 'Updated Description'",
        ),
      );
      assert.isTrue(
        await page2.evaluate(
          "window.msoTestApi.tasksEditor.tasks[0].title === 'Updated Task'",
        ),
      );
      assert.isTrue(
        await page2.evaluate(
          "window.msoTestApi.tasksEditor.tasks[0].description === 'Updated Description'",
        ),
      );
    });

    it("If one client modifies the value slightly later than the other, the later one will win", async function () {
      const [page1, page2] = await initClients(2);
      await page1.evaluate("window.msoTestApi.tasksEditor.registerTask()");
      // Wait for the task to appear on page2
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks.length === 1",
      );

      await page1.evaluate(
        "window.msoTestApi.tasksEditor.tasks[0].title = 'Updated Task'",
      );
      await new Promise((resolve) => setTimeout(resolve, 500)); // Slight delay
      await page2.evaluate(
        "window.msoTestApi.tasksEditor.tasks[0].title = 'Later Update'",
      );

      await page1.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks[0].title === 'Later Update'",
      );
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks[0].title === 'Later Update'",
      );
    });

    it("Deleting an object makes it disappear for all pages", async function () {
      const [page1, page2] = await initClients(2);
      await page1.evaluate("window.msoTestApi.tasksEditor.registerTask()");
      // Wait for the task to appear on page2
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks.length === 1",
      );

      await page1.evaluate("window.msoTestApi.tasksEditor.tasks[0].delete()");

      await page1.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks.length === 0",
      );
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks.length === 0",
      );
    });

    it("One client modifies property while another deletes object simultaneously", async function () {
      const [page1, page2] = await initClients(2);
      await page1.evaluate("window.msoTestApi.tasksEditor.registerTask()");
      // Wait for the task to appear on page2
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks.length === 1",
      );

      await Promise.all([
        page1.evaluate(
          "window.msoTestApi.tasksEditor.tasks[0].title = 'Updated Task'",
        ),
        page2.evaluate("window.msoTestApi.tasksEditor.tasks[0].delete()"),
      ]);

      // Wait for deletion to propagate (deletion takes precedence)
      await page1.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks.length === 0",
      );
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks.length === 0",
      );

      // Ensure no errors occurred on either page
      const errorsOnPage1: any[] = await page1.evaluate(
        "!!window.pomidorGlobalError",
      );
      const errorsOnPage2: any[] = await page2.evaluate(
        "!!window.pomidorGlobalError",
      );
      assert.isFalse(errorsOnPage1);
      assert.isFalse(errorsOnPage2);
    });

    it("If client changes property many times in quick succession, the last change should prevail", async function () {
      const [page1, page2] = await initClients(2);
      await page1.evaluate("window.msoTestApi.tasksEditor.registerTask()");
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks.length === 1",
      );

      await page1.evaluate(`
        window.msoTestApi.tasksEditor.tasks[0].title = 'Change 1';
        window.msoTestApi.tasksEditor.tasks[0].title = 'Change 2';
        window.msoTestApi.tasksEditor.tasks[0].title = 'Change 3';
      `);

      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks[0].title === 'Change 3'",
      );

      // Wait a bit to ensure things don't change afterwards
      await new Promise((resolve) => setTimeout(resolve, 1000));

      await page1.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks[0].title === 'Change 3'",
      );
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks[0].title === 'Change 3'",
      );
    });

    it("When going offline, changes should be queued and applied upon reconnection", async function () {
      const [page1, page2] = await initClients(2);
      const [ctx1, ctx2] = contexts;

      await page1.evaluate("window.msoTestApi.tasksEditor.registerTask()");
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks.length === 1",
      );
      await ctx1.setOffline(true);
      await page1.evaluate(
        "window.msoTestApi.tasksEditor.tasks[0].title = 'Offline Update'",
      );

      //Give it some time to ensure no errors are created
      await new Promise((resolve) => setTimeout(resolve, 2000));
      assert.isFalse(await page1.evaluate("!!window.pomidorGlobalError"));
      assert.equal(
        await page1.evaluate("window.msoTestApi.tasksEditor.tasks[0].title"),
        "Offline Update",
      );

      assert.equal(
        await page2.evaluate("window.msoTestApi.tasksEditor.tasks[0].title"),
        "Test Task",
      );

      await ctx1.setOffline(false);
      await page2.waitForFunction(
        "window.msoTestApi.tasksEditor.tasks[0].title === 'Offline Update'",
      );
    });
  });
}
