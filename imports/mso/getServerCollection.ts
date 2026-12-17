import type { ServerPojo } from "../mso/ObjectsPool";

/**
 * Looks up a collection previously defined with `new Mongo.Collection(name)`.
 */
export function getServerCollection(
  name: string,
): Mongo.Collection<ServerPojo, ServerPojo> {
  throw new Error("getServerCollection is not implemented yet!");
}
