import { pomidorUsers } from "#pomidor/common/users/pomidorUsers";
import { assert } from "chai";
import cleanupOldUsers from "#pomidor/srv/users/cleanupOldUsers";
import { tasksCollection } from "#pomidor/common/tasks/tasksCollection";
import sinon from "sinon";

if (Meteor.isServer && Meteor.isTest) {
  describe("cleanupOldUsers", function () {
    const createUser = async (options: Record<string, any>) => {
      options._id ??= options.username;
      await pomidorUsers.insertAsync(options);
    };
    const cleanup = async () => {
      //To ensure best safety, we only patch the Date object when we call cleanupOldUsers, and restore it immediately after.
      let fakeClock = sinon.useFakeTimers({
        now: new Date("2026-01-13"),
        toFake: ["Date"],
      });
      await cleanupOldUsers(3);
      fakeClock.restore();
    };
    beforeEach(async function () {
      await createUser({ username: "new1", lastLogin: new Date("2026-01-11") });
      await createUser({ username: "new2", lastLogin: new Date("2026-01-10") });
      await createUser({ username: "old1", lastLogin: new Date("2026-01-09") });
      await createUser({ username: "old2", lastLogin: new Date("2026-01-08") });
      await tasksCollection.insertAsync({ createdBy: "new1", title: "Task 1" });
      await tasksCollection.insertAsync({ createdBy: "new1", title: "Task 2" });
      await tasksCollection.insertAsync({ createdBy: "old1", title: "Task 3" });
      await tasksCollection.insertAsync({ createdBy: "old2", title: "Task 4" }); //
    });
    it("Only deletes users past the cutoff date", async function () {
      await cleanup();
      let user = await pomidorUsers.findOneAsync({ username: "new1" });
      assert.ok(user);
      user = await pomidorUsers.findOneAsync({ username: "new2" });
      assert.ok(user);
      user = await pomidorUsers.findOneAsync({ username: "old1" });
      assert.notOk(user);
      user = await pomidorUsers.findOneAsync({ username: "old2" });
      assert.notOk(user);
    });
    it("All tasks associated with the deleted users deleted", async function () {
      await cleanup();
      let tasksCount = await tasksCollection.rawCollection().countDocuments({});
      assert.equal(tasksCount, 2);
      let otherUserCount = await tasksCollection
        .rawCollection()
        .countDocuments({ createdBy: "new1" });
      assert.equal(otherUserCount, 2);
      let deletedUserCount = await tasksCollection
        .rawCollection()
        .countDocuments({ createdBy: "old1" });
      assert.equal(deletedUserCount, 0);
    });
  });
}
