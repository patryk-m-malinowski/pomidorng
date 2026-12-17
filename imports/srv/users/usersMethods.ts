import { Accounts } from "meteor/accounts-base";
import { Meteor } from "meteor/meteor";
import * as ConnectionUtils from "#pomidor/srv/connectionUtils";
import {
  getPomidorUserAsync,
  pomidorUsers,
} from "#pomidor/common/users/pomidorUsers";
import { MutexByKey } from "#pomidor/common/util/MutexByKey";
import { getPomidorSettings } from "#pomidor/common/getPomidorSettings";
import { tasksCollection } from "#pomidor/common/tasks/tasksCollection";
import { reqIsAdmin } from "../apiUtils";
import { PomidorUser } from "#pomidor/common/users/PomidorUser";
import MsoObject from "#pomidor/mso/MsoObject";

let mutexCreateUser = new MutexByKey();

Meteor.methods({
  /**
   *
   * @param id The ID of the user we are modifying
   * @param property Name of property we are modifying
   * @param value Value of the property to set
   */
  "pomidor.users.PomidorUser.update": async function (
    id: string,
    property: string,
    value: any,
  ): Promise<void> {
    if (property !== "isAdmin") {
      throw new Meteor.Error(
        403,
        "not-authorized: isAdmin is currently the only supported property name",
      );
    }

    if (!(id !== Meteor.userId() && (await reqIsAdmin()))) {
      throw new Meteor.Error(403, "not-authorized");
    }

    await pomidorUsers.updateAsync(id, { $set: { [property]: value } });
  },
  "pomidor.users.PomidorUser.setUsername": async function (
    id: string,
    username: string,
  ): Promise<{ ok?: boolean; error?: string }> {
    if (!(id && id === Meteor.userId())) {
      //usernames can only be changed by the users themselves, not even admins
      throw new Meteor.Error("not-authorized");
    }

    try {
      await Accounts.setUsername(id, username); //this indeed does return a promise. The TypeScript definition is be wrong, causing the LSP to think that awaiting will have no effect.
    } catch (e: any) {
      if (e.error === 403) {
        return { error: "username-taken" };
      }
      throw e;
    }
    return { ok: true };
  },

  "pomidor.users.PomidorUser.setPassword": async function (
    userId: string,
    password: string,
  ): Promise<void> {
    const user = await pomidorUsers.findOneAsync(userId);
    if (!user) {
      //perhaps it's been deleted
      return;
    }

    const reqUser = await getPomidorUserAsync();

    if (!reqUser) {
      throw new Meteor.Error("not-authorized");
    }

    if (!(reqUser._id === userId || reqUser.isAdmin || user.playgroundUser)) {
      throw new Meteor.Error("not-authorized");
    }
    await Accounts.setPasswordAsync(userId, password, { logout: false });
  },

  "pomidor.users.PomidorUser.insert": async function ({
    username,
    password,
    playgroundUser,
  }: {
    username: string;
    password: string;
    playgroundUser: boolean;
  }): Promise<{ userId?: string; error?: string }> {
    if (!this.connection?.clientAddress) {
      throw new Meteor.Error("not-authorized", "Missing connection info");
    }
    if (username.length > 32 || password.length > 32) {
      throw new Meteor.Error("overflow", "Username or password too long");
    }
    const ipHash = ConnectionUtils.getClientIpHash(
      this.connection!.clientAddress,
    );
    async function impl() {
      if (playgroundUser) {
        if (!Meteor.userId()) {
          // Only authenticated users can create playground users
          throw new Meteor.Error("not-authorized");
        }
      }
      const maxAccountsPerIp =
        getPomidorSettings().public.users.maxAccountsPerIp;
      //first check for abuse of the registration system by checking if we have exceeded the limit of registrations per IP address

      if (maxAccountsPerIp) {
        const registrationsFromIp = await pomidorUsers
          .rawCollection()
          .countDocuments({ registrationIp: ipHash });
        if (registrationsFromIp >= maxAccountsPerIp) {
          return { error: `account-limit-reached` };
        }
      }

      let properties: Record<string, any> = {
        registrationIp: ipHash,
        playgroundUser: playgroundUser,
      };

      const propertiesMeta = MsoObject.getPropertiesMeta(PomidorUser);

      //Go through every property in PomidorUser class and set the init values if not defined
      for (const propName of Object.keys(propertiesMeta)) {
        const propMeta = propertiesMeta[propName];
        if (propMeta.init !== undefined && properties[propName] === undefined) {
          properties[propName] = propMeta.init;
        }
      }

      let id;
      try {
        id = await Accounts.createUserAsync({ username, password });
      } catch (e: any) {
        if (e.error === 403) {
          return { error: "username-taken" };
        }
        throw e;
      }

      try {
        await pomidorUsers.updateAsync(id, {
          $set: properties,
        });
      } catch (e) {
        //remove the user if anything went wrong
        await pomidorUsers.removeAsync(id);
        throw e;
      }

      return { userId: id ?? undefined };
    }

    //Ensure this is mutexed per IP so we can reliably stop abuse of the registration system.
    return await mutexCreateUser.queue(ipHash, impl);
  },

  "pomidor.users.PomidorUser.delete": async function (
    id: string,
  ): Promise<void> {
    const user = await pomidorUsers.findOneAsync(id);

    if (!user) {
      return;
    }

    const admin = await reqIsAdmin();
    //Users can remove themselves
    //Admins can remove anyone
    //Playground users can be removed by any registered user
    if (
      !(
        id === Meteor.userId() ||
        admin ||
        (Meteor.userId() && user.playgroundUser)
      )
    ) {
      throw new Meteor.Error(403, "not-authorized");
    }
    if (id === Meteor.userId()) {
      //Has to be done as a microtask, because if we delete the user that is invoking this request then strange things happen.
      queueMicrotask(() => deletePomidorUser(id));
    } else {
      await deletePomidorUser(id);
    }
  },

  "pomidor.users.getConnectionInfo": async function (): Promise<Object> {
    return {
      clientAddress: this.connection!.clientAddress,
      httpHeaders: this.connection!.httpHeaders,
    };
  },
});

/**
 * Deletes a Pomidor user, and all tasks created by that user.
 * @param id
 * @returns
 */
export async function deletePomidorUser(id: string) {
  await pomidorUsers.removeAsync(id);
  //delete all tasks created by this user
  await tasksCollection.removeAsync({ createdBy: id });
}
