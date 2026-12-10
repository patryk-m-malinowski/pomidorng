import { Mongo } from "meteor/mongo";
import { ServerPojo } from "#pomidor/common/mso/ObjectsPool";

/**
 * @type {Mongo.Collection<ServerPojo, ServerPojo>}
 */
export const tasks: Mongo.Collection<ServerPojo, ServerPojo> =
  new Mongo.Collection("tasks.Task");
