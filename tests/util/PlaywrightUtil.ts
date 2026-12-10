import { chromium, Browser } from "playwright";

export async function launchChromium(): Promise<Browser> {
  return await chromium.launch({
    headless: true,
    args: ["--remote-debugging-port=9222"],
  });
}
