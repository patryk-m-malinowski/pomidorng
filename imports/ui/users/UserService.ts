import { Injectable, signal } from "@angular/core";
import { PomidorUser } from "../../common/users/PomidorUser";
import { PoolFactory } from "../../mso/PoolFactory";
import type { ServerPojo } from "../../mso/ObjectsPool";
import { getPomidorUser } from "../../common/users/pomidorUsers";
import { Tracker } from "meteor/tracker";

@Injectable({ providedIn: "root" })
export default class UserService {
  public user = signal<PomidorUser | null>(null);
  constructor() {
    Tracker.autorun(() => {
      const handle = Meteor.subscribe("pomidor.users.PomidorUser");
      if (!handle.ready()) return;
      const pojo = getPomidorUser();
      this.user.set(
        pojo
          ? PoolFactory.instance
              .getPool(PomidorUser)
              .createOrUpdate(pojo as unknown as ServerPojo)
          : null,
      );
    });
  }
}
