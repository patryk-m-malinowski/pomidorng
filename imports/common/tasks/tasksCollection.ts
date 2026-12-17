import { Mongo } from "meteor/mongo";
import { ServerPojo } from "#pomidor/mso/ObjectsPool";

/**
 * @type {Mongo.Collection<ServerPojo, ServerPojo>}
 */
export const tasksCollection: Mongo.Collection<ServerPojo, ServerPojo> =
  new Mongo.Collection("tasks.Task");
