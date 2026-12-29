import { getServerCollection } from "./getServerCollection";
import { signal, type WritableSignal } from "@angular/core";
import { ServerPojo } from "../mso/ObjectsPool";
import { PoolFactory } from "./PoolFactory";
import { Random } from "meteor/random";
import { Tracker } from "meteor/tracker";

export interface ClassDecOptions {
  /**
   * Name of Mongo collection.
   * By default, it's the same as the namespace.
   */
  collectionName?: string;
  /**
   * Whether this class can be registered on the client
   */
  clientRegisterable?: boolean;
  /**
   * Fully-qualified namespace of the class. Must exclude the class name itself.
   * A good convention would be [app name].[module name], e.g. "pomidor.tasks"
   */
  namespace: string;
}

export interface ClassMeta extends ClassDecOptions {
  /**
   * The fully-qualified name of the class, comprising its namespace and the name of class itself.
   * Used a prefix for Meteor server methods.
   */
  fqName: string;
  /**
   * @override
   * This option is now mandatory.
   */
  collectionName: string;
  /**
   * @override
   * This option is now mandatory.
   */
  clientRegisterable: boolean;
}

/**
 * This is defined by the user
 */
export interface PropertyDecOptions {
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

export interface PropertyMeta extends PropertyDecOptions {
  client: "readonly" | "hidden" | "readwrite";
}

const symMeta = Symbol("mso.metaData"); //Used when we want to attach MSO-specific metadata to a class/object.
const symProperties = Symbol("mso.properties");
export default abstract class MsoObject {
  public static readonly PROPERTY_CHANGE_WAIT_TIME: number = 2000; // Default wait time for property changes before server updates are applied
  /**
   * @decorator
   */
  public static Class(options: ClassDecOptions) {
    return function (constructor: new () => MsoObject) {
      const meta: ClassMeta = {
        fqName: `${options.namespace}.${constructor.name}`,
        collectionName: options.namespace,
        clientRegisterable: true,
        ...options,
      };
      MsoObject.classByName[meta.fqName] = constructor;
      (constructor as any)[symMeta] = meta;
    };
  }
  /**
   * @decorator
   */
  public static Property(options?: PropertyDecOptions) {
    const meta: PropertyMeta = {
      client: "readwrite",
      ...options,
    };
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
  public static getClassMeta(clazz: new () => MsoObject): ClassMeta {
    return (clazz as any)[symMeta];
  }

  /**
   *
   * @param clazz
   * @returns A list of property metadata for the given class, indexed by the property name
   */
  public static getPropertiesMeta(
    clazz: new () => MsoObject,
  ): Record<string, PropertyMeta> {
    return (clazz.prototype as any)[symProperties] ?? {};
  }
  constructor() {
    if (Meteor.isServer) {
      throw new Error(
        "Currently, MsoObject instances cannot be created on the server yet.",
      );
    }
    if (!(this.constructor as any)[symMeta]) {
      throw new Error(
        `Class metadata is not defined for ${this.constructor.name}. Did you forget to add the @MsoObject.Class decorator?`,
      );
    }
    for (const property in this[symProperties]) {
      this.propertySignals[property] = signal(undefined);
    }
  }
  private static classByName: Record<string, new () => MsoObject> = {};
  /**
   * Whether it's updating with data from the server
   */
  private updatingFromServer = 0;

  private registering = false;
  public _id: string | null = null;
  private propertySignals: Record<string, WritableSignal<any>> = {};
  /**
   * Only relevant for registered objects
   */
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
  declare private [symProperties]: Record<string, PropertyMeta>;

  public static getClassByName(fqName: string): new () => MsoObject {
    return MsoObject.classByName[fqName];
  }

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
    for (const prop in source) {
      this.setPropertyFromServer(prop, (source as any)[prop]);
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
    try {
      this.copyInitValues();

      const meta = MsoObject.getClassMeta(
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
          throw new Error(`Class '${meta.fqName}' is not client-registrable.`);
        }
        while (true) {
          this._id = Random.id();
          if (pool.getById(this._id)) {
            continue;
          }
          pool.addObject(this);
          const out = await Meteor.callAsync(
            meta.fqName + ".insert",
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
      this.registering = false;
    }
  }

  /**
   * Deletes the object from the server.
   */
  public async delete() {
    if (!this._id) {
      throw new Error(`Object is not registered.`);
    }
    if (this.deleted) {
      throw new Error(`Object is already deleted.`);
    }

    this.deleted = true;

    const meta = MsoObject.getClassMeta(
      this.constructor as new () => MsoObject,
    );
    if (Meteor.isServer) {
      const collection = getServerCollection(meta.collectionName);
      await collection.removeAsync(this._id);
    } else {
      await Meteor.callAsync(meta.fqName + ".delete", this._id);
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
    const value = signal();
    if (value === undefined) {
      if (!this.registered) {
        return this[symProperties][propertyKey].init;
      }
      throw new Error(
        `Property '${propertyKey}' is not available on object ${this}. This means it hasn't been sent to the client via your subscription.`,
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
    const oldValue = signal();
    if (value !== oldValue) {
      if (!this.updatingFromServer && this.registered) {
        if (this.deleted) {
          throw new Error(`Cannot change properties on a deleted object.`);
        }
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
    const meta = MsoObject.getClassMeta(
      this.constructor as new () => MsoObject,
    );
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
    void Meteor.callAsync(
      meta.fqName + ".update",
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
    const userCooldownMs = MsoObject.PROPERTY_CHANGE_WAIT_TIME;
    const attemptApply = () => {
      const queued = this.queuedServerPropertyUpdates[propertyKey];
      if (queued) {
        clearTimeout(queued.timer);
        delete this.queuedServerPropertyUpdates[propertyKey];
      }
      const now = Date.now();
      const lastUserSetAt = this.lastUserPropertySetAt[propertyKey] ?? 0;
      const elapsedSinceUserSet = now - lastUserSetAt;

      if (!this.registered || elapsedSinceUserSet >= userCooldownMs) {
        this.updatingFromServer++;
        try {
          (this as any)[propertyKey] = value;
        } finally {
          this.updatingFromServer--;
        }
        return;
      } else {
        const delay = userCooldownMs - elapsedSinceUserSet;
        this.queuedServerPropertyUpdates[propertyKey] = {
          value,
          timer: setTimeout(attemptApply, delay),
        };
      }
    };
    attemptApply();
  }

  public serialize(): ServerPojo {
    const obj = { _id: this._id } as ServerPojo;
    for (const propertyKey in this[symProperties] ?? {}) {
      const value = this.propertySignals[propertyKey]();
      if (value !== undefined) {
        obj[propertyKey] = value;
      }
    }
    return obj;
  }

  /**
   * Copies the initial values for all properties that have an `init` value defined
   * are are still undefined.
   */
  private copyInitValues(): void {
    for (const propertyKey in this[symProperties] ?? {}) {
      const meta = this[symProperties][propertyKey];
      const initValue = meta.init;
      let value = this.propertySignals[propertyKey]();

      if (value === undefined) {
        if (initValue !== undefined) {
          value = initValue;
        } else if (meta.client === "readwrite") {
          throw new Error(
            `Client-editable property '${propertyKey}' is undefined and has no init value.`,
          );
        }
      }
      this.propertySignals[propertyKey].set(value);
    }
  }

  public isDeleted(): boolean {
    return this.deleted;
  }
}

/**
 * Make this class globally accessible.
 */
if (!Meteor.isProduction && Meteor.isClient) {
  window.MsoObject = MsoObject;
}
