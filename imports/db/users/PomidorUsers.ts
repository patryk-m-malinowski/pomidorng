import type { Mongo } from "meteor/mongo";
import { Meteor } from "meteor/meteor";
import { ServerPojo } from "#pomidor/common/mso/ObjectsPool";

export const pomidorUsers = Meteor.users as any as Mongo.Collection<ServerPojo>;

export function getPomidorUser(): ServerPojo | null {
  if (Meteor.isServer) {
    throw new Error("getPomidorUser should not be called on the server");
  }
  return Meteor.user() as ServerPojo | null;
}

export async function getPomidorUserAsync(): Promise<ServerPojo | null> {
  return (await Meteor.userAsync()) as ServerPojo | null;
}
