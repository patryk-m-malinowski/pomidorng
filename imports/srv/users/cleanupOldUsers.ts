import * as Dates from "#pomidor/common/util/dates";
import { pomidorUsers } from "#pomidor/common/users/pomidorUsers";
import { deletePomidorUser } from "#pomidor/srv/users/usersMethods";

/**
 *
 * @param maxAgeDays Users last logged in at least this days ago will be deleted.
 */
export default async function cleanupOldUsers(
  maxAgeDays: number,
): Promise<void> {
  const cutoffDate = Dates.addDays(new Date(), -maxAgeDays);
  const toDelete = await pomidorUsers
    .rawCollection()
    .find(
      { isAdmin: { $ne: true }, lastLogin: { $lt: cutoffDate } },
      { projection: { _id: 1 } },
    )
    .toArray();
  await Promise.all(toDelete.map((user) => deletePomidorUser(user._id!)));
}
