import { MutexByKey } from "#pomidor/common/util/MutexByKey";
import { assert } from "chai";

if (Meteor.isServer && !Meteor.isAppTest) {
  describe("MutexByKey", async function () {
    it("should execute tasks for the same key sequentially", async function () {
      let mutex = new MutexByKey();
      let promises = [];
      let out = "";
      promises.push(
        mutex.queue(1, async () => {
          out += "t1s,";
          await new Promise((resolve) => setTimeout(resolve, 50));
          out += "t1e,";
        }),
      );
      mutex.queue(1, async () => {
        out += "t2s,";
        await new Promise((resolve) => setTimeout(resolve, 50));
        out += "t2e,";
        return "task2";
      });
      let promise = mutex.queue(1, async () => {
        out += "t4s,";
        await new Promise((resolve) => setTimeout(resolve, 50));
        out += "t4e,";
        return "task4";
      });
      promises.push(
        mutex.queue(2, async () => {
          out += "t3s,";
          await new Promise((resolve) => setTimeout(resolve, 30));
        }),
      );

      //test rejection
      try {
        await mutex.queue(3, () => Promise.reject("oops!"));
        assert.fail("Expected error was not thrown");
      } catch (e) {
        assert.equal(e, "oops!", "Error should be propagated");
      }

      const t4result = await promise;
      assert.equal(
        out,
        "t1s,t3s,t1e,t2s,t2e,t4s,t4e,",
        "Order of tasks execution",
      );
      assert.equal(t4result, "task4", "Result of task is returned");
    });
  });
}
