import { getServerCollection } from "./getServerCollection";
import { signal, type WritableSignal } from "@angular/core";
import { ServerPojo } from "./ObjectsPool";
import { PoolFactory } from "./PoolFactory";
import { Random } from "meteor/random";
import { Tracker } from "meteor/tracker";

export interface ClassMeta {
  collectionName: string;
  clientRegisterable?: boolean;
}

/**
 * This is defined by the user
 */
export interface PropertyMeta {
  /**
   * What the default value is when the object is first created and registered.
   */
  init?: any;
  /**
   * Specifies the client-side access level for this property.
   * Default: readwrite
   */
  client?: "readonly" | "hidden" | "readwrite";
}

const symMeta = Symbol("mso.metaData"); //Used when we want to attach MSO-specific metadata to a class/object.
const symProperties = Symbol("mso.properties");
export default abstract class MsoObject {
  /**
   * @decorator
   */
  public static Meta(meta: ClassMeta) {
    return function (constructor: new () => MsoObject) {
      meta.clientRegisterable ??= true;
      (constructor as any)[symMeta] = meta;
    };
  }
  /**
   * @decorator
   */
  public static Property(meta?: PropertyMeta) {
    meta ??= {};
    meta.client ??= "readwrite";
    return function (prototype: MsoObject, propertyKey: string) {
      prototype[symProperties] ??= {};
      prototype[symProperties][propertyKey] = meta;
      if (Meteor.isClient) {
        if (meta.client === "hidden") {
          return;
        }
      }
      Object.defineProperty(prototype, propertyKey, {
        set(this: MsoObject, v) {
          return this.setRemoteProperty(propertyKey, v);
        },
        get(this: MsoObject) {
          return this.getRemoteProperty(propertyKey);
        },
        enumerable: true,
        configurable: true,
      });
    };
  }
  public static getClazzMeta(clazz: new () => MsoObject): ClassMeta {
    return (clazz as any)[symMeta];
  }
  constructor() {
    if (!(this.constructor as any)[symMeta]) {
      throw new Error(
        `Class metadata is not defined for ${this.constructor.name}. Did you forget to add the @MsoObject.Meta decorator?`,
      );
    }
    for (let property in this[symProperties]) {
      this.propertySignals[property] = signal(undefined);
    }
  }
  /**
   * Whether it's updating with data from the server
   */
  private updatingFromServer = 0;

  //Has to be protected because the PomidorUser class needs access to it,
  //because registration of that class is special.
  //I will create a generic MSO user class in the future.
  protected registering = false;
  public _id: string | null = null;
  private propertySignals: Record<string, WritableSignal<any>> = {};
  private lastUserPropertySetAt: Record<string, number> = {};
  private queuedServerPropertyUpdates: Record<
    string,
    { value: any; timer: ReturnType<typeof setTimeout> }
  > = {};
  private pendingServerData: ServerPojo | null = null;
  private deleted = false;
  /**
   * Defined on the prototype
   */
  declare [symProperties]: Record<string, PropertyMeta>;

  public get registered(): boolean {
    return !!this._id && !this.registering;
  }

  /**
   * Internal use only. Do not call manually.
   * @param source
   */
  public update(source: ServerPojo, force?: boolean): void {
    if (this.registering && !force) {
      this.pendingServerData = source;
      return;
    }
    this.updatingFromServer++;
    try {
      for (let prop in source) {
        this.setPropertyFromServer(prop, (source as any)[prop]);
      }
    } finally {
      this.updatingFromServer--;
    }
  }

  /**
   * Call this method on a new instance that you're created to register it on the server.
   */
  public async register(): Promise<void> {
    if (this._id) {
      throw new Error(`Object is already registered with _id ${this._id}`);
    }
    if (this.registering) {
      throw new Error(`Object is already in the process of registering.`);
    }
    if (this.registered) {
      throw new Error(`Object is already registered.`);
    }
    this.registering = true;

    const pool = PoolFactory.instance.getPool(
      this.constructor as new () => MsoObject,
    );
    const { promise, resolve } = Promise.withResolvers<void>();
    pool.addPendingRegistration(promise);
    try {
      this.copyInitValues();

      let meta = MsoObject.getClazzMeta(
        this.constructor as new () => MsoObject,
      );
      if (Meteor.isServer) {
        const { _id, ...doc } = this.serialize();
        const collection = getServerCollection(meta.collectionName);
        this._id = (await collection.insertAsync(
          (_id ? { _id, ...doc } : doc) as any,
        )) as string;
      } else {
        if (!meta.clientRegisterable) {
          throw new Error(
            `Class ${meta.collectionName} is not client-registrable.`,
          );
        }
        while (true) {
          this._id = Random.id();
          if (pool.getById(this._id)) {
            continue;
          }
          pool.addObject(this);
          let out = await Meteor.callAsync(
            meta.collectionName + ".insert",
            this.serialize(),
          );

          if (out == "idExists") {
            pool.removeObject(this);
            continue;
          }

          break;
        }

        //Wait for any pending server updates so we have the most recent data before applying pending server data:
        await new Promise((r) => Tracker.afterFlush(r));

        if (this.pendingServerData) {
          this.update(this.pendingServerData, true);
          this.pendingServerData = null;
        }
      }
      const id = this._id;
      if (typeof id !== "string") {
        throw new Error(
          `Failed to register object, invalid id returned: ${id}. Please make sure your server method returns the id.`,
        );
      }
    } catch (e) {
      this._id = null;
      throw e;
    } finally {
      pool.removePendingRegistration(promise);
      resolve();
      this.registering = false;
    }
  }

  /**
   * Deletes the object from the server.
   */
  async delete() {
    if (!this._id) {
      throw new Error(`Object is not registered.`);
    }
    if (this.deleted) {
      throw new Error(`Object is already deleted.`);
    }

    this.deleted = true;

    let meta = MsoObject.getClazzMeta(this.constructor as new () => MsoObject);
    if (Meteor.isServer) {
      const collection = getServerCollection(meta.collectionName);
      await collection.removeAsync(this._id);
    } else {
      await Meteor.callAsync(meta.collectionName + ".delete", this._id);
    }

    PoolFactory.instance
      .getPool(this.constructor as new () => MsoObject)
      .removeObject(this);
  }

  /**
   * Gets the value of a remote property. Same as the native getter.
   */
  public getRemoteProperty(propertyKey: string): any {
    const signal = this.propertySignals[propertyKey];
    let value = signal();
    if (value === undefined) {
      if (!this.registered) {
        return this[symProperties][propertyKey].init;
      }
      throw new Error(
        `Property ${propertyKey} is not available. This means it hasn't been sent to the client via your subscription.`,
      );
    }
    return value;
  }

  /**
   * Sets the value of the remote property.
   * Same as native setter.
   * @param propertyKey
   * @param value
   */
  public setRemoteProperty(propertyKey: string, value: any): void {
    const signal = this.propertySignals[propertyKey];
    let oldValue = signal();
    if (value !== oldValue) {
      if (!this.updatingFromServer) {
        this.lastUserPropertySetAt[propertyKey] = Date.now();
      }
      signal.set(value);
      this.onPropertyChange(propertyKey, value, oldValue);
    }
  }

  private onPropertyChange(propertyKey: string, value: any, oldValue: any) {
    if (this.updatingFromServer) {
      return;
    }
    if (this.registering) {
      throw new Error(
        `It is not possible to change properties while the object is registering..`,
      );
    }
    if (!this._id) {
      //not registered yet, ignore
      return;
    }
    if (this.deleted) {
      throw new Error(`Cannot change properties on a deleted object.`);
    }
    let meta = MsoObject.getClazzMeta(this.constructor as new () => MsoObject);
    if (Meteor.isClient) {
      if (this[symProperties][propertyKey]?.client !== "readwrite") {
        throw new Error(`Cannot change readonly property '${propertyKey}'.`);
      }
    }
    if (Meteor.isServer) {
      const collection = getServerCollection(meta.collectionName);
      collection
        .updateAsync(this._id, { $set: { [propertyKey]: value } })
        .catch((e) => console.error(e));
      return;
    }
    Meteor.callAsync(
      meta.collectionName + ".update",
      this._id,
      propertyKey,
      value,
    );
  }

  private setPropertyFromServer(propertyKey: string, value: any): void {
    if (propertyKey === "_id") {
      this._id = value;
      return;
    }
    const userCooldownMs = 2000;
    const attemptApply = () => {
      const queued = this.queuedServerPropertyUpdates[propertyKey];
      if (queued) {
        clearTimeout(queued.timer);
        delete this.queuedServerPropertyUpdates[propertyKey];
      }
      const now = Date.now();
      const lastUserSetAt = this.lastUserPropertySetAt[propertyKey] ?? 0;
      const elapsedSinceUserSet = now - lastUserSetAt;

      if (elapsedSinceUserSet >= userCooldownMs) {
        (this as any)[propertyKey] = value;
        return;
      } else {
        this.queuedServerPropertyUpdates[propertyKey] = {
          value,
          timer: setTimeout(attemptApply, userCooldownMs - elapsedSinceUserSet),
        };
      }
    };
    attemptApply();
  }

  public serialize(): ServerPojo {
    let obj = { _id: this._id } as ServerPojo;
    for (let propertyKey in this[symProperties] ?? {}) {
      obj[propertyKey] = this.propertySignals[propertyKey]();
    }
    return obj;
  }

  /**
   * Copies the initial values for all properties that have an `init` value defined
   * are are still undefined.
   */
  protected copyInitValues(): void {
    for (let propertyKey in this[symProperties] ?? {}) {
      let initValue = this[symProperties][propertyKey].init;
      let value = this.propertySignals[propertyKey]();

      if (value === undefined) {
        if (initValue !== undefined) {
          value = initValue;
        } else {
          throw new Error(
            `Property '${propertyKey}' is undefined and has no init value.`,
          );
        }
      }
      this.propertySignals[propertyKey].set(value);
    }
  }
}
