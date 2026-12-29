/// <reference types="mocha" />

import type MsoObject from "#pomidor/mso/MsoObject.ts";

export {};

declare global {
  interface Window {
    /**
     * The MsoObject constructor. Not available in production.
     */
    MsoObject: Function;
    /**
     * Integration test API. Available only when Meteor.isAppTest is set to true.
     */
    msoTestApi: any;
    /**
     * Integration test API. Available only when Meteor.isAppTest is set to true.
     */
    pomidorTestApi: any;
    /**
     * Whether an unhandled error or promise rejection has occurred globally.
     */
    pomidorGlobalError: any;
  }
}
