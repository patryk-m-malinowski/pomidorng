import * as Dates from "#pomidor/common/util/dates";
import "#pomidor/srv/users/usersMethods";
import "#pomidor/srv/users/usersPublications";
import { Accounts } from "meteor/accounts-base";
import type { PomidorUser } from "#pomidor/common/users/PomidorUser";
import { pomidorUsers } from "#pomidor/common/users/pomidorUsers";
import { deletePomidorUser } from "#pomidor/srv/users/usersMethods";
import "#pomidor/srv/tasks/tasksPublications";
import "#pomidor/srv/tasks/tasksMethods";

async function cleanupOldUsers() {
  const cutoffDate = Dates.addDays(new Date(), -7);
  const toDelete = await pomidorUsers
    .rawCollection()
    .find(
      { isAdmin: { $ne: true }, lastLogin: { $lt: cutoffDate } },
      { projection: { _id: 1 } },
    )
    .toArray();
  await Promise.all(
    toDelete.map((user) => {
      return deletePomidorUser(user._id!);
    }),
  );

  setTimeout(cleanupOldUsers, 60 * 1000); // run every minute
}

cleanupOldUsers();

Accounts.onLogin((info: { user: PomidorUser }) => {
  pomidorUsers.updateAsync(info.user._id!, { $set: { lastLogin: new Date() } });
});
