import { bootstrapApplication } from "@angular/platform-browser";
import { Meteor } from "meteor/meteor";
import { App } from "#pomidor/ui/App";
import { appConfig } from "#pomidor/ui/AppConfig";

if (Meteor.isAppTest) {
  window.msoTestApi = window.msoTestApi || {};
  //For now, they will be the same object,
  //but when we  separate MSO from Pomidor,
  //we will make them different
  window.pomidorTestApi = window.msoTestApi;
}

Meteor.startup(() => {
  bootstrapApplication(App, appConfig).catch((err) => console.error(err));
});
