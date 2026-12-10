import { defineConfig } from "@meteorjs/rspack";
import { createConfig } from "@nx/angular-rspack";

/**
 * Rspack configuration for Meteor projects.
 *
 * Provides typed flags on the `Meteor` object, such as:
 * - `Meteor.isClient` / `Meteor.isServer`
 * - `Meteor.isDevelopment` / `Meteor.isProduction`
 * - …and other flags available
 *
 * Use these flags to adjust your build settings based on environment.
 */
export default defineConfig((async (Meteor: any): Promise<any> => {
  const angularConfig = await createConfig({
    options: {
      browser: Meteor.mainClientEntry,
      index: "client/main.html",
      // Absolute asset URLs so scripts resolve from "/" on nested routes
      deployUrl: "/",
      sourceMap: {
        scripts: true,
        styles: true,
        vendor: false,
        hidden: false,
      },
      optimization: Meteor.isProduction,
    },
  });

  console.log("RSPACK CONFIG:", {
    isClient: Meteor.isClient,
    isServer: Meteor.isServer,
    isTest: Meteor.isTest,
    isAppTest: Meteor.isAppTest,
    mainClientEntry: Meteor.mainClientEntry,
    mainClientHtmlEntry: Meteor.mainClientHtmlEntry,
  });

  if (Meteor.isClient) {
    const browserConfig = angularConfig.find((config) => config.name === "browser");
    if (!browserConfig) {
      throw new Error("Angular Rspack did not provide a browser configuration");
    }

    if (Meteor.isTest) {
      // Meteor loads the test bundle as a classic script, not an ES module.
      browserConfig.output = {
        ...browserConfig.output,
        module: false,
        scriptType: false,
        chunkFormat: "array-push",
        chunkLoading: "jsonp",
        workerChunkLoading: "import-scripts",
      };
      browserConfig.optimization = {
        ...browserConfig.optimization,
        runtimeChunk: false,
      };
    }
    return browserConfig;
  }

  if (Meteor.isServer && Meteor.isTest) {
    return Meteor.compileWithMeteor(["playwright"]);
  }

  return {};
}) as any);
