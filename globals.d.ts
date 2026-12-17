/// <reference types="mocha" />

import type MsoObject from "#pomidor/common/mso/MsoObject.ts";

export {};

declare global {
  interface Window {
    MsoObject: Function;
    msoTestApi: any;
    pomidorTestApi: any;
    pomidorGlobalError: any;
  }
}
