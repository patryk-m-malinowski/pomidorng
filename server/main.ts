import "#pomidor/srv/users/usersMethods";
import "#pomidor/srv/users/usersPublications";
import { Accounts } from "meteor/accounts-base";
import { pomidorUsers } from "#pomidor/common/users/pomidorUsers";
import "#pomidor/srv/tasks/tasksPublications";
import "#pomidor/srv/tasks/tasksMethods";
import { ServerPojo } from "#pomidor/mso/ObjectsPool";
import cleanupOldUsers from "#pomidor/srv/users/cleanupOldUsers";
import USERS_CONSTANTS from "#pomidor/common/users/usersConstants";

async function cleanupOldUsersLoop() {
  while (true) {
    try {
      await cleanupOldUsers(USERS_CONSTANTS.DELETE_AFTER_DAYS);
    } catch (e: any) {
      console.error("Error during cleanupOldUsers:", e);
    }
    await new Promise((resolve) => setTimeout(resolve, 60 * 1000));
  }
}
void cleanupOldUsersLoop();

Accounts.onLogin((info: { user: ServerPojo }) => {
  pomidorUsers.updateAsync(info.user._id!, { $set: { lastLogin: new Date() } });
});
