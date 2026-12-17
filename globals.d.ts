/// <reference types="mocha" />

import type MsoObject from "#pomidor/mso/MsoObject.ts";

export {};

declare global {
  interface Window {
    MsoObject: Function;
    msoTestApi: any;
    pomidorTestApi: any;
    pomidorGlobalError: any;
  }
}
