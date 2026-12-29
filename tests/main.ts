import { tasksCollection } from "#pomidor/common/tasks/tasksCollection";
import { pomidorUsers } from "#pomidor/common/users/pomidorUsers";
import "./unit/mso/mso.test";
import "./unit/srv/tasks/tasks.test";
import "./unit/srv/users/users.test";
import "./unit/common/util/util.test";

if (Meteor.isServer) {
  beforeEach(async function () {
    await Promise.all([
      pomidorUsers.removeAsync({}),
      tasksCollection.removeAsync({}),
    ]);
  });
}

//This shouldn't be needed because Meteor is supposed to automatically load the main.ts files when Meteor.isAppTest is set to true,
// however this doesn't seem to work right now due to a bug in Meteor so we have to do it manually.
if (Meteor.isAppTest) {
  if (Meteor.isClient) {
    import("../client/main");
  } else {
    import("../server/main");
    // has to be dynamic import because otherwise we get problems with Playwright
    import("./integration/mso/mso.test");
    import("./integration/pomidor/pomidor.test");
  }
}
