import { Meteor } from "meteor/meteor";
import { assert } from "chai";
import * as sinon from "sinon";
import { assertRejects, callMeteorMethod } from "../../../util/TestUtil";
import { pomidorUsers } from "#pomidor/common/users/pomidorUsers";
import {
  getPomidorSettings,
  type PomidorSettings,
} from "#pomidor/common/getPomidorSettings";

if (Meteor.isServer && !Meteor.isAppTest) {
  describe("users methods", function () {
    let sandbox: sinon.SinonSandbox;
    let updateSpy: sinon.SinonSpy;
    let removeAsyncSpy: sinon.SinonSpy;
    let setUsernameStub: sinon.SinonStub;
    let setPasswordAsyncStub: sinon.SinonStub;
    let createUserAsyncSpy: sinon.SinonSpy;
    const settings: PomidorSettings = {
      public: {
        developer: {
          fullName: "John Smith",
          email: "jsmith@email.com",
          homepage: "example.com",
        },
        users: {
          maxAccountsPerIp: 5,
        },
      },
    };
    let currentUser: string | null = null;
    let userIds: Record<string, string> = {};

    before(async function () {
      //has to be dynamic import so we don't load this on the client
      await import("#pomidor/srv/users/usersMethods");
    });

    beforeEach(async function () {
      sandbox = sinon.createSandbox();
      currentUser = null;
      userIds = {};

      const addUser = async (user: any) => {
        user.registrationIp = "none";
        const id = await pomidorUsers.insertAsync(user);
        if (!user.username) throw new Error();
        userIds[user.username as string] = id;
        return id;
      };

      await addUser({ username: "user1" });
      await addUser({ username: "user2" });
      await addUser({ username: "playground1", playgroundUser: true });
      await addUser({ username: "admin1", isAdmin: true });

      sandbox.replace(Meteor, "settings", settings);
      sandbox.stub(Meteor, "userId").callsFake(() => currentUser ?? null);
      sandbox
        .stub(Meteor, "userAsync")
        .callsFake(async () =>
          currentUser
            ? ((await pomidorUsers.findOneAsync(currentUser)) ?? null)
            : null,
        );

      //Stub Accounts
      createUserAsyncSpy = sandbox.spy(Accounts, "createUserAsync");

      updateSpy = sandbox.spy(pomidorUsers, "updateAsync");
      removeAsyncSpy = sandbox.spy(pomidorUsers, "removeAsync");
      setUsernameStub = sandbox
        .stub(Accounts, "setUsername")
        .callsFake(async (id: string, username: string) => {
          await pomidorUsers.updateAsync(id, { $set: { username } });
        });
      setPasswordAsyncStub = sandbox
        .stub(Accounts, "setPasswordAsync")
        .resolves();
    });

    afterEach(async function () {
      sandbox.restore();
    });

    describe("pomidor.users.PomidorUser.insert", function () {
      const context = { connection: { clientAddress: "127.0.0.1" } };

      it("success: Normal user registration", async function () {
        currentUser = null;
        await callMeteorMethod("pomidor.users.PomidorUser.insert", context, {
          username: "normaluser",
          password: "password",
          playgroundUser: false,
        });
        const user = await pomidorUsers.findOneAsync({
          username: "normaluser",
        });
        assert.ok(user);
        assert.notOk(user.lastLogin, "lastLogin should not be set initially");
        assert.equal(user.isAdmin, false, "Default property set");
        assert.equal(user.playgroundUser, false, "Default property set");
        assert.isAbove(
          user.createdAt.getTime(),
          Date.now() - 500,
          "User creation time is recent",
        );
      });

      it("sanity: rejection when connection info is missing", async function () {
        currentUser = null;
        await assertRejects(
          () =>
            callMeteorMethod(
              "pomidor.users.PomidorUser.insert",
              { connection: {} },
              {
                username: "test",
                password: "password",
                playgroundUser: false,
              },
            ),
          "not-authorized",
          "Method call does not reject as expected.",
        );
      });

      it("security: only authenticated users can create playground users", async function () {
        currentUser = null;
        await assertRejects(
          () =>
            callMeteorMethod("pomidor.users.PomidorUser.insert", context, {
              username: "test",
              password: "password",
              playgroundUser: true,
            }),
          "not-authorized",
          "Method call does not reject as expected.",
        );
        sinon.assert.notCalled(createUserAsyncSpy);
      });

      it("security: cannot create user with same username, in parallel", async function () {
        currentUser = null;
        const username = "duplicateuser";
        const promises = [
          callMeteorMethod("pomidor.users.PomidorUser.insert", context, {
            username,
            password: "password",
            playgroundUser: false,
          }),
          callMeteorMethod("pomidor.users.PomidorUser.insert", context, {
            username,
            password: "password",
            playgroundUser: false,
          }),
        ];
        const results = await Promise.all(promises);

        const rejected = results.filter((r) => r.error === "username-taken");
        const count = await pomidorUsers
          .rawCollection()
          .countDocuments({ username });

        assert.equal(rejected.length, 1, "One request should fail");
        assert.equal(
          count,
          1,
          "Only one user with the duplicate username should exist",
        );
      });

      it("success: successful playground user registration", async function () {
        currentUser = userIds.user1;
        const result = await callMeteorMethod(
          "pomidor.users.PomidorUser.insert",
          context,
          {
            username: "playgrounduser",
            password: "password",
            playgroundUser: true,
          },
        );
        const user = await pomidorUsers.findOneAsync({
          username: "playgrounduser",
        });
        assert.ok(user);
        assert.equal(user.isAdmin, false, "Default property set");
        assert.equal(user.playgroundUser, true, "Default property set");
      });

      it("security: users registration limit", async function () {
        const limit = getPomidorSettings().public.users.maxAccountsPerIp;
        for (let i = 0; i < limit; i++) {
          await callMeteorMethod("pomidor.users.PomidorUser.insert", context, {
            username: `test${i}`,
            password: "password",
          });
        }

        const result = await callMeteorMethod(
          "pomidor.users.PomidorUser.insert",
          context,
          {
            username: `testfail`,
            password: "password",
          },
        );

        assert.deepEqual(result, { error: "account-limit-reached" });

        await callMeteorMethod(
          "pomidor.users.PomidorUser.insert",
          { connection: { clientAddress: "127.0.0.2" } },
          {
            username: `testotheraddr`,
            password: "password",
          },
        );

        const nonExistentUser = await pomidorUsers.findOneAsync({
          username: `testfail`,
        });
        assert.notOk(nonExistentUser);
        const user = await pomidorUsers.findOneAsync({
          username: `testotheraddr`,
        });
        assert.ok(user);
        assert.equal(user.isAdmin, false, "Default property not set");
        assert.equal(user.playgroundUser, false, "Default property not set");
      });

      it("success: accounts limit: max users register in parallel", async function () {
        let promises: Promise<any>[] = [];
        const initialCount = await pomidorUsers
          .rawCollection()
          .countDocuments({});
        for (
          let i = 0;
          i < getPomidorSettings().public.users.maxAccountsPerIp;
          i++
        ) {
          promises.push(
            callMeteorMethod("pomidor.users.PomidorUser.insert", context, {
              username: `test${i}`,
              password: "password",
            }),
          );
        }
        await Promise.all(promises);
        const count = await pomidorUsers.rawCollection().countDocuments({});
        assert.equal(
          count - initialCount,
          getPomidorSettings().public.users.maxAccountsPerIp,
        );
      });

      it("security: failure: one user too many register in parallel", async function () {
        let promises: Promise<any>[] = [];
        const initialCount = await pomidorUsers
          .rawCollection()
          .countDocuments({});
        for (
          let i = 0;
          i < getPomidorSettings().public.users.maxAccountsPerIp + 1;
          i++
        ) {
          promises.push(
            callMeteorMethod("pomidor.users.PomidorUser.insert", context, {
              username: `test${i}`,
              password: "password",
            }),
          );
        }
        const results = await Promise.all(promises);
        const rejected = results.filter(
          (r) => r.error === "account-limit-reached",
        );
        assert.equal(
          rejected.length,
          1,
          "One request should be rejected due to account limit",
        );
        assert.include(
          rejected[0].error,
          "account-limit-reached",
          "Rejected reason should indicate account limit reached",
        );
        const count = await pomidorUsers.rawCollection().countDocuments({});
        assert.equal(
          count - initialCount,
          getPomidorSettings().public.users.maxAccountsPerIp,
        );
      });
      it("rejection: username too long", async function () {
        try {
          await callMeteorMethod("pomidor.users.PomidorUser.insert", context, {
            username: "A".repeat(1000),
            password: "password",
          });
          assert.fail(
            "Expected method to throw an error for too long username",
          );
        } catch (error: any) {
          assert.include(error.message, "overflow");
        }
      });
      it("rejection: password too long", async function () {
        try {
          await callMeteorMethod("pomidor.users.PomidorUser.insert", context, {
            username: "testuser",
            password: "A".repeat(1000),
          });
          assert.fail(
            "Expected method to throw an error for too long password",
          );
        } catch (error: any) {
          assert.include(error.message, "overflow");
        }
      });
    });

    describe("pomidor.users.PomidorUser.delete", function () {
      it("success: can delete another user if admin", async function () {
        currentUser = userIds.admin1;
        await callMeteorMethod(
          "pomidor.users.PomidorUser.delete",
          null,
          userIds.user2,
        );
        assert.deepEqual(removeAsyncSpy.args, [[userIds.user2]]);
        const present = await pomidorUsers.findOneAsync(userIds.user2);
        assert.notOk(present);
      });
      it("security: cannot delete user if unauthenticated", async function () {
        currentUser = null;
        await assertRejects(
          () =>
            callMeteorMethod(
              "pomidor.users.PomidorUser.delete",
              null,
              userIds.user1,
            ),
          "not-authorized",
          "Method call does not reject as expected.",
        );
        sinon.assert.notCalled(removeAsyncSpy);
      });
      it("success: user can delete themselves", async function () {
        currentUser = userIds.user1;
        await callMeteorMethod(
          "pomidor.users.PomidorUser.delete",
          null,
          userIds.user1,
        );
        await new Promise((resolve) => setTimeout(resolve, 50)); //Because the user deletes themselves, it's not deleted from database yet when the method call resolves; it's in a separate microtask, hence the timeout
        assert.deepEqual(removeAsyncSpy.args, [[userIds.user1]]);
      });
      it("security: cannot delete another user if not admin", async function () {
        currentUser = userIds.user1;
        await assertRejects(
          () =>
            callMeteorMethod(
              "pomidor.users.PomidorUser.delete",
              null,
              userIds.user2,
            ),
          "not-authorized",
          "Method call does not reject as expected.",
        );
        sinon.assert.notCalled(removeAsyncSpy);
      });
      it("security: cannot delete playground user if unauthenticated", async function () {
        currentUser = null;
        await assertRejects(
          () =>
            callMeteorMethod(
              "pomidor.users.PomidorUser.delete",
              null,
              userIds.playground1,
            ),
          "not-authorized",
          "Method call does not reject as expected.",
        );
        sinon.assert.notCalled(removeAsyncSpy);
      });
      it("success: can delete playground user if not admin", async function () {
        currentUser = userIds.user1;
        await callMeteorMethod(
          "pomidor.users.PomidorUser.delete",
          null,
          userIds.playground1,
        );
        assert.deepEqual(removeAsyncSpy.args, [[userIds.playground1]]);
        const user = await pomidorUsers.findOneAsync(userIds.playground1);
        assert.notOk(user);
      });
      it("success: can safely delete a non-existent user", async function () {
        currentUser = userIds.admin1;
        await callMeteorMethod(
          "pomidor.users.PomidorUser.delete",
          null,
          "non-existent-user",
        );
        sinon.assert.notCalled(removeAsyncSpy);
      });
    });

    describe("pomidor.users.PomidorUser.update", function () {
      for (const value of [true, false]) {
        it(`security: does not let a non-admin set their own isAdmin to ${value}`, async function () {
          currentUser = userIds.user1;
          await assertRejects(
            () =>
              callMeteorMethod(
                "pomidor.users.PomidorUser.update",
                null,
                userIds.user1,
                "isAdmin",
                value,
              ),
            "not-authorized",
            "Method call does not reject as expected.",
          );
          sinon.assert.notCalled(updateSpy);
        });

        it(`security: does not let an admin set their own isAdmin to ${value}`, async function () {
          currentUser = userIds.admin1;
          await assertRejects(
            () =>
              callMeteorMethod(
                "pomidor.users.PomidorUser.update",
                null,
                userIds.admin1,
                "isAdmin",
                value,
              ),
            "not-authorized",
            "Method call does not reject as expected.",
          );
          sinon.assert.notCalled(updateSpy);
        });
      }

      it("security: cannot change isAdmin when current user is not admin", async function () {
        currentUser = userIds.user1;
        await assertRejects(
          () =>
            callMeteorMethod(
              "pomidor.users.PomidorUser.update",
              null,
              userIds.user2,
              "isAdmin",
              true,
            ),
          "not-authorized",
          "Method call does not reject as expected.",
        );
        sinon.assert.notCalled(updateSpy);
      });

      it("success: lets an admin change another user's isAdmin", async function () {
        currentUser = userIds.admin1;
        await callMeteorMethod(
          "pomidor.users.PomidorUser.update",
          null,
          userIds.user2,
          "isAdmin",
          true,
        );
        assert.deepEqual(updateSpy.args, [
          [userIds.user2, { $set: { isAdmin: true } }],
        ]);
        const user = await pomidorUsers.findOneAsync({ _id: userIds.user2 });
        assert.isTrue(user!.isAdmin);
      });

      describe("cannot change user's properties which should not be changed", function () {
        const forbiddenProperties = [
          "createdAt",
          "username",
          "lastLogin",
          "registrationIp",
          "password",
          "playgroundUser",
          "somePropertyThatDoesNotExist",
          "profile",
        ];
        for (const admin of [true, false]) {
          for (const property of forbiddenProperties) {
            it(`security: does not let a user change the property ${property}, as admin: ${admin}`, async function () {
              currentUser = admin ? userIds.admin1 : userIds.user1;
              await assertRejects(
                () =>
                  callMeteorMethod(
                    "pomidor.users.PomidorUser.update",
                    null,
                    userIds.user1,
                    property,
                    "someValue",
                  ),
                "not-authorized",
                `Method call does not reject as expected for property ${property}.`,
              );
              sinon.assert.notCalled(updateSpy);
            });
          }
        }
      });
    });

    describe("pomidor.users.PomidorUser.setUsername", function () {
      it("success: can change username for themselves", async function () {
        currentUser = userIds.user1;
        await callMeteorMethod(
          "pomidor.users.PomidorUser.setUsername",
          null,
          userIds.user1,
          "newUsername",
        );
        assert.deepEqual(setUsernameStub.args, [
          [userIds.user1, "newUsername"],
        ]);
      });
      for (const isPlayground of [true, false]) {
        it(`security: cannot change username for ${isPlayground ? "" : "non-"}playground user if not themselves, even if admin`, async function () {
          currentUser = userIds.admin1;
          await assertRejects(
            () =>
              callMeteorMethod(
                "pomidor.users.PomidorUser.setUsername",
                null,
                isPlayground ? userIds.playground1 : userIds.user1,
                "newUsername",
              ),
            "not-authorized",
            "Method call does not reject as expected.",
          );
          sinon.assert.notCalled(setUsernameStub);
        });
      }
    });

    describe("pomidor.users.PomidorUser.setPassword", function () {
      it("success: can change password for themselves", async function () {
        currentUser = userIds.user1;
        await callMeteorMethod(
          "pomidor.users.PomidorUser.setPassword",
          null,
          userIds.user1,
          "newPassword",
        );
        assert.deepEqual(setPasswordAsyncStub.args, [
          [userIds.user1, "newPassword", { logout: false }],
        ]);
      });
      it("security: cannot change password for non-playground user if not themselves and not admin", async function () {
        currentUser = userIds.user1;
        await assertRejects(
          () =>
            callMeteorMethod(
              "pomidor.users.PomidorUser.setPassword",
              null,
              userIds.user2,
              "newPassword",
            ),
          "not-authorized",
          "Method call does not reject as expected.",
        );
        sinon.assert.notCalled(setPasswordAsyncStub);
      });

      it("success: can change password for non-playground user if not themselves but admin", async function () {
        currentUser = userIds.admin1;
        await callMeteorMethod(
          "pomidor.users.PomidorUser.setPassword",
          null,
          userIds.user2,
          "newPassword",
        );
        assert.deepEqual(setPasswordAsyncStub.args, [
          [userIds.user2, "newPassword", { logout: false }],
        ]);
      });

      it("success: playground users can have their password changed by any registered user", async function () {
        currentUser = userIds.user1;
        await callMeteorMethod(
          "pomidor.users.PomidorUser.setPassword",
          null,
          userIds.playground1,
          "newPassword",
        );
        assert.deepEqual(setPasswordAsyncStub.args, [
          [userIds.playground1, "newPassword", { logout: false }],
        ]);
      });

      it("security: playground users cannot have their password changed by non-registered users", async function () {
        currentUser = null;
        await assertRejects(
          () =>
            callMeteorMethod(
              "pomidor.users.PomidorUser.setPassword",
              null,
              userIds.user2,
              "newPassword",
            ),
          "not-authorized",
          "Method call does not reject as expected.",
        );
        sinon.assert.notCalled(setPasswordAsyncStub);
      });

      it("success: can safely change password for non-existent user", async function () {
        currentUser = userIds.admin1;
        await callMeteorMethod(
          "pomidor.users.PomidorUser.setPassword",
          null,
          "non-existent-user",
          "newPassword",
        );
        sinon.assert.notCalled(setPasswordAsyncStub);
      });
    });
  });
}
