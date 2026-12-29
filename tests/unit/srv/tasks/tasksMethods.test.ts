import { tasksCollection } from "#pomidor/common/tasks/tasksCollection";
import { pomidorUsers } from "#pomidor/common/users/pomidorUsers";
import { assert } from "chai";
import * as sinon from "sinon";
import { callMeteorMethod } from "../../../util/TestUtil";
import { TASKS_CONSTANTS } from "#pomidor/common/tasks/tasksConstants";

if (Meteor.isServer && Meteor.isTest) {
  if (Meteor.isAppTest) {
    throw new Error("Please fix!");
  }

  describe("Tasks Methods", function () {
    let sandbox: sinon.SinonSandbox;
    let currentUser: string | null = null;

    before(async function () {
      //has to be dynamic import so we don't load this on the client
      await import("#pomidor/srv/tasks/tasksMethods");
    });

    beforeEach(async function () {
      await tasksCollection.removeAsync({});
      await pomidorUsers.insertAsync({
        _id: "user1",
        username: "user1",
      });
      sandbox = sinon.createSandbox();
      sandbox.stub(Meteor, "userId").callsFake(() => currentUser ?? null);
      sandbox
        .stub(Meteor, "userAsync")
        .callsFake(async () =>
          currentUser
            ? ((await pomidorUsers.findOneAsync(currentUser)) ?? null)
            : null,
        );
    });

    afterEach(function () {
      sandbox.restore();
    });
    describe("pomidor.tasks.Task.insert", function () {
      it("success: authorized user can insert tasks", async function () {
        currentUser = "user1";
        const taskId = await callMeteorMethod(
          "pomidor.tasks.Task.insert",
          null,
          {
            title: "Test Task",
            description: "Test Description",
          },
        );
        const task = await tasksCollection.findOneAsync(taskId);
        assert.ok(task);
        assert.equal(task.title, "Test Task");
        assert.equal(task.description, "Test Description");
        assert.equal(task.createdBy, "user1");
      });
      it("security: non-authorized user cannot insert a task", async function () {
        currentUser = null;
        try {
          await callMeteorMethod("pomidor.tasks.Task.insert", null, {
            title: "Test Task",
            description: "Test Description",
          });
          assert.fail(
            "Expected method to throw an error for unauthorized user",
          );
        } catch (error: any) {
          assert.include(error.message, "not-authorized");
        }
      });
      it(`security: maximum of ${TASKS_CONSTANTS.MAX_TASKS_PER_USER} tasks can be created by a user, series`, async function () {
        currentUser = "user1";
        for (let i = 0; i < TASKS_CONSTANTS.MAX_TASKS_PER_USER; i++) {
          await callMeteorMethod("pomidor.tasks.Task.insert", null, {
            title: `Task ${i}`,
            description: "Test Description",
          });
        }
        try {
          await callMeteorMethod("pomidor.tasks.Task.insert", null, {
            title: "Exceed Task",
            description: "Test Description",
          });
          assert.fail(
            "Expected method to throw an error for exceeding max tasks",
          );
        } catch (error: any) {
          assert.include(error.message, "task-limit-reached");
        }

        //Remove one task and make sure you can create another one again
        const randomTask = (await tasksCollection.findOneAsync({}))!;
        await callMeteorMethod(
          "pomidor.tasks.Task.delete",
          null,
          randomTask._id,
        );

        await callMeteorMethod("pomidor.tasks.Task.insert", null, {
          title: "Final Task",
          description: "Test Description",
        });
      });

      it(`security: maximum of ${TASKS_CONSTANTS.MAX_TASKS_PER_USER} tasks can be created by a user, parallel`, async function () {
        currentUser = "user1";
        let promises = [];

        for (let i = 0; i < TASKS_CONSTANTS.MAX_TASKS_PER_USER + 1; i++) {
          promises.push(
            callMeteorMethod("pomidor.tasks.Task.insert", null, {
              title: `Task ${i}`,
              description: "Test Description",
            }),
          );
        }

        const results = await Promise.allSettled(promises);
        const rejected = results.filter((r) => r.status === "rejected");
        assert.equal(rejected.length, 1, "One request should fail");
        assert.include(
          (rejected[0] as PromiseRejectedResult).reason.message,
          "task-limit-reached",
        );

        //Remove one task and make sure you can create another one again
        const randomTask = await tasksCollection.findOneAsync({});
        assert.ok(randomTask);
        await callMeteorMethod(
          "pomidor.tasks.Task.delete",
          null,
          randomTask._id,
        );

        await callMeteorMethod("pomidor.tasks.Task.insert", null, {
          title: "Final Task",
          description: "Test Description",
        });
      });
      it("rejection: task title too long", async function () {
        currentUser = "user1";
        try {
          await callMeteorMethod("pomidor.tasks.Task.insert", null, {
            title: "A".repeat(TASKS_CONSTANTS.MAX_TITLE_LENGTH + 1),
            description: "Test Description",
          });
          assert.fail("Expected method to throw an error for too long title");
        } catch (error: any) {
          assert.include(error.message, "title-too-long");
        }
        const count = await tasksCollection.rawCollection().countDocuments({});
        assert.equal(count, 0, "No tasks should be created for too long title");
      });
      it("rejection: task description too long", async function () {
        currentUser = "user1";
        try {
          await callMeteorMethod("pomidor.tasks.Task.insert", null, {
            title: "Test Title",
            description: "A".repeat(TASKS_CONSTANTS.MAX_DESCRIPTION_LENGTH + 1),
          });
          assert.fail(
            "Expected method to throw an error for too long description",
          );
        } catch (error: any) {
          assert.include(error.message, "description-too-long");
        }
        const count = await tasksCollection.rawCollection().countDocuments({});
        assert.equal(
          count,
          0,
          "No tasks should be created for too long description",
        );
      });
      it("requirement: returns code on duplicate task ID", async function () {
        currentUser = "user1";
        const taskId = await callMeteorMethod(
          "pomidor.tasks.Task.insert",
          null,
          {
            title: "Test Task",
            description: "Test Description",
          },
        );
        const result = await callMeteorMethod(
          "pomidor.tasks.Task.insert",
          null,
          {
            _id: taskId,
            title: "Test Task",
            description: "Test Description",
          },
        );
        assert.equal(result, "idExists");
      });
    });
    describe("pomidor.tasks.Task.delete", function () {
      it("success: authorized users can delete tasks", async function () {
        currentUser = "user1";
        const taskId = await callMeteorMethod(
          "pomidor.tasks.Task.insert",
          null,
          {
            title: "Test Task",
            description: "Test Description",
          },
        );
        await callMeteorMethod("pomidor.tasks.Task.delete", null, taskId);
        const task = await tasksCollection.findOneAsync({ _id: taskId });
        assert.isNotOk(task);
      });
      it("security: non-authorized users cannot delete tasks", async function () {
        currentUser = "user1";
        const taskId = await callMeteorMethod(
          "pomidor.tasks.Task.insert",
          null,
          {
            title: "Test Task",
            description: "Test Description",
          },
        );
        currentUser = null;
        try {
          await callMeteorMethod("pomidor.tasks.Task.delete", null, taskId);
          assert.fail(
            "Expected method to throw an error for unauthorized user",
          );
        } catch (error: any) {
          // Expect an error to be thrown
          assert.include(error.message, "not-authorized");
        }
      });
    });

    describe("pomidor.tasks.Task.update", function () {
      it("success: authorized users can update tasks", async function () {
        currentUser = "user1";
        const taskId = await callMeteorMethod(
          "pomidor.tasks.Task.insert",
          null,
          {
            title: "Test Task",
            description: "Test Description",
          },
        );
        await callMeteorMethod(
          "pomidor.tasks.Task.update",
          null,
          taskId,
          "title",
          "Updated Task",
        );
        const task = await tasksCollection.findOneAsync({ _id: taskId });
        assert.equal(task?.title, "Updated Task");
      });
      it("security: non-authorized users cannot update tasks", async function () {
        currentUser = "user1";
        const taskId = await callMeteorMethod(
          "pomidor.tasks.Task.insert",
          null,
          {
            title: "Test Task",
            description: "Test Description",
          },
        );
        currentUser = null;
        try {
          await callMeteorMethod(
            "pomidor.tasks.Task.update",
            null,
            taskId,
            "title",
            "Updated Task",
          );
          assert.fail(
            "Expected method to throw an error for unauthorized user",
          );
        } catch (error: any) {
          assert.include(error.message, "not-authorized");
        }
      });
      for (const admin of [true, false]) {
        it(`security: cannot change createdBy of task, when admin is ${admin}`, async function () {
          currentUser = "user1";
          const id = await callMeteorMethod("pomidor.tasks.Task.insert", null, {
            title: `Test`,
            description: "Test Description",
          });

          try {
            await callMeteorMethod(
              "pomidor.tasks.Task.update",
              null,
              id,
              "createdBy",
              "anotherUserId",
            );
            assert.fail(
              "Expected method to throw an error for changing createdBy",
            );
          } catch (error: any) {
            assert.include(error.message, "not-authorized");
          }
        });
      }
      it("reject: title too long", async function () {
        currentUser = "user1";
        await tasksCollection.insertAsync({
          _id: "taskId",
          title: "Test Task",
          description: "Test Description",
          createdBy: "user1",
        });
        try {
          await callMeteorMethod(
            "pomidor.tasks.Task.update",
            null,
            "taskId",
            "title",
            "a".repeat(TASKS_CONSTANTS.MAX_TITLE_LENGTH + 1),
          );
          assert.fail("Expected method to throw an error for too long title");
        } catch (error: any) {
          assert.include(error.message, "title-too-long");
        }
      });
      it("reject: description too long", async function () {
        currentUser = "user1";
        await tasksCollection.insertAsync({
          _id: "taskId",
          title: "Test Task",
          description: "Test Description",
          createdBy: "user1",
        });
        try {
          await callMeteorMethod(
            "pomidor.tasks.Task.update",
            null,
            "taskId",
            "description",
            "a".repeat(TASKS_CONSTANTS.MAX_DESCRIPTION_LENGTH + 1),
          );
          assert.fail(
            "Expected method to throw an error for too long description",
          );
        } catch (error: any) {
          assert.include(error.message, "description-too-long");
        }
      });
    });
  });
}
