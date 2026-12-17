import { Meteor } from "meteor/meteor";

export interface PomidorSettings extends Meteor.Settings {
  public: {
    developer: {
      fullName: string;
      email: string;
      homepage: string;
    };
    users: {
      maxAccountsPerIp: number;
    };
  };
}

export const getPomidorSettings: () => PomidorSettings = () =>
  Meteor.settings as PomidorSettings;
