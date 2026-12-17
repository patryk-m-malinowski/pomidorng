import { pomidorUsers } from "#pomidor/common/users/PomidorUsers";
import { assert } from "chai";
import { callMeteorMethod } from "../../util/TestUtil";
import { PomidorSettings } from "#pomidor/common/PomidorSettings";
import * as sinon from "sinon";

if (Meteor.isServer && Meteor.isTest) {
  describe("users publication", function () {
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
    before(async function () {
      //has to be dynamic import so we don't load this on the client
      await import("#pomidor/srv/users/usersPublications");
    });
    beforeEach(async function () {
      // Setup code for each test, if needed
      sinon.replace(Meteor, "settings", settings);
    });
    afterEach(function () {
      sinon.restore();
    });
    it("users publication blocks correct properties", async function () {
      const context = { connection: { clientAddress: "127.0.0.1" } };
      await callMeteorMethod("pomidor.users.PomidorUser.insert", context, {
        username: "user1",
        password: "password",
      });

      let cursor = (Meteor as any).server.publish_handlers[
        "pomidor.users.PomidorUser"
      ].call(null);

      const users = await cursor.fetchAsync();
      assert.isArray(users, "Expected users to be an array");
      assert.isTrue(users.length > 0, "Expected at least one user");
      assert.equal(
        users[0].username,
        "user1",
        "Expected username to be 'user1'",
      );
      assert.isUndefined(
        users[0].registrationIp,
        "Expected registrationIp to be undefined",
      );
      assert.isUndefined(
        users[0].services,
        "Expected services to be undefined",
      );
    });
  });
}
