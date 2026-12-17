import MsoObject from "#pomidor/common/mso/MsoObject";
import { ServerPojo } from "#pomidor/common/mso/ObjectsPool";
import { PoolFactory } from "#pomidor/common/mso/PoolFactory";
import { assert } from "chai";
import * as sinon from "sinon";
import { StockItem } from "./StockItem";
import { Random } from "meteor/random";

if (Meteor.isClient && !Meteor.isAppTest) {
  describe("MsoObject unit", function () {
    let sandbox: sinon.SinonSandbox;
    const propertyWaitTime = 100;

    /**
     * Whether to simulate an "id already exists" scenario during registration
     */
    let idAlreadyExists = false;

    //For spying purposes
    let onRegistration = (data: ServerPojo) => {};
    const serverMethods: Record<string, Function> = {
      insert(data: ServerPojo) {
        if (idAlreadyExists) {
          idAlreadyExists = false;
          return "idExists";
        }
        onRegistration(data);
      },
      update(id: string, propertyName: string, value: any) {
        //empty
      },
      delete(id: string) {
        //empty
      },
    };

    /**
     * Simulates an object updating from server with data
     *
     * @param item The MsoObject instance to update
     * @param serverData The current server data for the object
     * @param changes Optional changes to apply to the server data before updating the object
     */
    const updateFromServer = <T extends MsoObject>(
      item: T,
      serverData: ServerPojo,
      changes?: Partial<ServerPojo>,
    ) => {
      if (changes) {
        Object.assign(serverData, changes);
      }
      const pool = PoolFactory.instance.getPool(
        item.constructor as new () => T,
      );
      pool.createOrUpdate(serverData);
    };

    let updateSpy: sinon.SinonSpy;
    let insertSpy: sinon.SinonSpy;
    let deleteSpy: sinon.SinonSpy;

    beforeEach(function () {
      onRegistration = () => {};
      sandbox = sinon.createSandbox();
      sandbox.replace(MsoObject, "PROPERTY_CHANGE_WAIT_TIME", propertyWaitTime);
      sandbox
        .stub(Meteor, "call")
        .throws(
          "Meteor.call is not allowed on the client. We use callAsync instead.",
        );

      sandbox.stub(Meteor, "callAsync").callsFake(async function (
        methodName: string,
        ...args: any[]
      ) {
        if (!methodName.startsWith("mso.test.StockItem")) {
          throw new Error("Unexpected method call: " + methodName);
        }

        const endName = methodName.split(".").pop();
        return serverMethods[endName!].apply(null, args);
      });
      updateSpy = sandbox.spy(serverMethods, "update");
      insertSpy = sandbox.spy(serverMethods, "insert");
      deleteSpy = sandbox.spy(serverMethods, "delete");
    });
    afterEach(function () {
      sandbox.restore();
    });

    it("Registration correct behaviour", async function () {
      let item = new StockItem();
      assert.equal(item.barcode, "123456", "Check init barcode value");
      item.name = "BBQ Pasta Salad";
      sinon.assert.notCalled(
        updateSpy,
        //"Update method not called before register",
      );
      await item.register();
      sinon.assert.calledOnceWithExactly(
        insertSpy,
        {
          _id: item._id,
          barcode: "123456",
          name: "BBQ Pasta Salad",
          description: "",
        },
        //"Register method should be called once after register",
      );
      sinon.assert.notCalled(updateSpy);
    });

    it("changing properties should call update method", async function () {
      const serverData: any = {
        _id: Random.id(),
        name: "Initial name",
      };

      const pool = PoolFactory.instance.getPool(StockItem);
      let item = pool.createOrUpdate(serverData);

      item.name = "Updated Test Item";
      sinon.assert.calledOnceWithExactly(
        updateSpy,
        item._id,
        "name",
        "Updated Test Item",
        //"Update method should be called once after property change",
      );
    });

    it("updating from server correct behaviour", async function () {
      const serverData = { _id: Random.id(), barcode: "7890", name: "Walnuts" };
      const pool = PoolFactory.instance.getPool(StockItem);
      const item = pool.createOrUpdate(serverData);
      assert.equal(
        item.barcode,
        serverData.barcode,
        "Barcode should be updated from server data",
      );
      assert.equal(
        item.name,
        serverData.name,
        "Name should be updated from server data",
      );
      assert.equal(
        item._id,
        serverData._id,
        "ID should be updated from server data",
      );
      sinon.assert.notCalled(updateSpy);
    });

    it("Error thrown when attempting to access property not sent by server", async function () {
      const serverData = { _id: Random.id(), barcode: "7890" };
      const pool = PoolFactory.instance.getPool(StockItem);
      const item = pool.createOrUpdate(serverData);

      try {
        const name = item.name;
        assert.fail("Accessing property 'name' should throw an error");
      } catch (e) {
        assert.instanceOf(e, Error, "Property 'name' is not available.");
      }
    });

    it("Objects coming from server not duplicated", async function () {
      let serverData: any = {
        _id: Random.id(),
        barcode: "7890",
        readonly: "readonlyValue",
      };
      const pool = PoolFactory.instance.getPool(StockItem);
      const item = pool.createOrUpdate(serverData);

      Object.assign(serverData, {
        barcode: "707",
        description: "It's yummy!",
      });
      const item2 = pool.createOrUpdate(serverData);

      assert.equal(
        item,
        item2,
        "Item should be the same instance after update from server",
      );
    });

    it("Server updates held back for some time after client types", async function () {
      let serverData: any = {
        _id: Random.id(),
        barcode: "7890",
        description: "d1",
      };

      const pool = PoolFactory.instance.getPool(StockItem);
      let item = pool.createOrUpdate(serverData);

      item.description = "It's delicious!"; //Simulate user typing
      assert.equal(
        item.description,
        "It's delicious!",
        "Client update should be reflected immediately",
      );

      sinon.assert.calledOnceWithExactly(
        updateSpy,
        item._id,
        "description",
        "It's delicious!",
      );

      updateSpy.resetHistory();

      updateFromServer(item, serverData, {
        description: "It's delicious! Yum!",
        barcode: "777",
      });

      assert.equal(
        item.description,
        "It's delicious!",
        "Server updates should be held back for a short time after client update",
      );

      assert.equal(
        item.barcode,
        "777",
        "Barcode should be updated immediately because it wasn't changed by client",
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      assert.equal(
        item.description,
        "It's delicious!",
        "Server updates should still be held back after too short time after client update",
      );
      await new Promise((resolve) =>
        setTimeout(resolve, propertyWaitTime + 20),
      );
      assert.equal(
        item.description,
        "It's delicious! Yum!",
        "Server updates should be applied after the wait time",
      );

      updateFromServer(item, serverData, {
        description: "It's cool!",
      });
      assert.equal(
        item.description,
        "It's cool!",
        "Server updates should be applied immediately after cooldown",
      );
      sinon.assert.notCalled(updateSpy);
      //---
    });

    it("Most recent value taken from server after client cooldown", async function () {
      let serverData: any = {
        _id: Random.id(),
        barcode: "7890",
        description: "ds",
      };

      const pool = PoolFactory.instance.getPool(StockItem);
      let item = pool.createOrUpdate(serverData);

      //simulate typing:
      item.description = "It's amazing!";

      updateFromServer(item, serverData, {
        description: "It's amazing! Highly recommend!",
      });

      await new Promise((resolve) => setTimeout(resolve, 10));

      updateFromServer(item, serverData, {
        description: "Tasty!",
      });

      assert.equal(
        item.description,
        "It's amazing!",
        "Server updates should be held back after two server updates",
      );

      await new Promise((resolve) =>
        setTimeout(resolve, propertyWaitTime + 10),
      );
      assert.equal(
        item.description,
        "Tasty!",
        "Most recent server update should be applied after the client cooldown period",
      );
    });

    it("Property changes on unregistered object don't cause server blockages", async function () {
      let item = new StockItem();
      item.name = "New name";
      item.description = "New description";
      await item.register();
      let serverData = {
        _id: item._id!,
        name: "Server name",
      };
      updateFromServer(item, serverData);
      assert.equal(
        item.name,
        "Server name",
        "Server name should be applied from server data",
      );
    });

    it("deletion", async function () {
      let serverData: any = {
        _id: Random.id(),
        barcode: "7890",
        description: "d1",
      };

      const pool = PoolFactory.instance.getPool(StockItem);
      let item = pool.createOrUpdate(serverData);
      await item.delete();

      sinon.assert.calledOnceWithExactly(deleteSpy, item._id);
      assert.isTrue(
        item.isDeleted(),
        "Item should be marked as deleted after calling delete",
      );
      try {
        item.description = "After deleted";
        assert.fail("Changing property after deletion should throw an error");
      } catch (e) {
        assert.instanceOf(
          e,
          Error,
          "Cannot change properties on a deleted object",
        );
      }
    });

    it("Re-attempted registration when ID already exists on server", async function () {
      idAlreadyExists = true;
      let item = new StockItem();
      await item.register();
      sinon.assert.calledTwice(insertSpy);
    });

    it("Server data accepted during registration", async function () {
      let item = new StockItem();
      item.name = "Initial name";
      item.description = "Initial description";
      onRegistration = () => {
        assert.isOk(
          item._id,
          "Item should have an _id before server data is applied",
        );
        const serverData = {
          _id: item._id,
          name: "Server name",
          description: "Server description",
        };
        updateFromServer(item, serverData);
      };

      await item.register();
      assert.equal(
        item.description,
        "Server description",
        "Server data should be applied during registration (description)",
      );

      assert.equal(
        item.name,
        "Server name",
        "Server data should be applied during registration (name)",
      );
      sinon.assert.notCalled(updateSpy);
    });

    it("Error when client-editable property has not been set and has not init value", async function () {
      @MsoObject.Class({
        namespace: "pomidor.test",
      })
      class TestClass extends MsoObject {
        @MsoObject.Property()
        declare foo: string;
      }

      let item = new TestClass();
      try {
        await item.register();
        assert.fail(
          "Registration should fail when client-editable property has no init value",
        );
      } catch (e) {
        assert.instanceOf(
          e,
          Error,
          "Client-editable property 'foo' is undefined and has no init value", //cbh
        );
      }
    });

    it("Cannot register object when clientRegisterable is set to false", async function () {
      @MsoObject.Class({
        namespace: "mso.test",
        clientRegisterable: false,
      })
      class TestClass extends MsoObject {
        @MsoObject.Property({ init: "foo" })
        declare foo: string;
      }

      let item = new TestClass();
      try {
        await item.register();
        assert.fail(
          "Registration should fail when clientRegisterable is false",
        );
      } catch (e) {
        assert.instanceOf(
          e,
          Error,
          "Class 'mso.test.TestClass' is not client-registerable",
        );
      }
    });
  });
}
