import { assert } from "chai";
import type { Page } from "playwright";
/**
 *
 * @param cb The async function expected to throw an error
 * @param expectedError The expected error message or part of it
 * @param message The message to display if the assertion fails
 * @returns
 */
export async function assertRejects(
  cb: () => Promise<any>,
  expectedError: string,
  message: string,
): Promise<void> {
  try {
    await cb();
  } catch (e: any) {
    assert.include("" + e, expectedError, message);
    return;
  }
  assert.fail(message);
}

/**
 * Helper function to call Meteor methods in tests.
 * @param methodName Name of the Meteor method to call
 * @param context The this context for the Meteor method call (usually an object with connection info)
 * @param args Arguments to pass to the Meteor method.
 * @returns The result of the Meteor method call
 */
export function callMeteorMethod(
  methodName: string,
  context: any,
  ...args: any[]
) {
  return (Meteor as any).server.method_handlers[methodName].call(
    context,
    ...args,
  );
}

export const registerInClient = async (page: Page, username: string) => {
  await page.getByTestId("create-account-button").click();
  await page.locator("[name='username']").fill(username);
  await page.locator("input[name='password']").fill("password");
  await page.locator("input[name='confirmPassword']").fill("password");
  await page.locator("[name='acceptTerms']").click();
  await page.getByTestId("btn-register").click();
  await page.waitForFunction("window.msoTestApi.tasksEditor !== undefined");
};

/**
 * Waits until a callback returns true.
 * Repeately calls the callback until it returns true or the timeout is reached.
 * @param callback
 * @param param1 An object containing optional timeout and interval values
 * @returns
 */
export async function waitUntil(
  callback: () => Promise<boolean>,
  { timeout = 5000, interval = 200 } = {},
) {
  const start = Date.now();

  while (Date.now() - start < timeout) {
    if (await callback()) {
      return true;
    }

    await new Promise((resolve) => setTimeout(resolve, interval));
  }

  throw new Error(`Condition not met within ${timeout}ms`);
}
