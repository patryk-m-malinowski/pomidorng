import { getServerCollection } from "./getServerCollection";
import MsoObject from "./MsoObject";

export interface ServerPojo {
  _id: string;
  [key: string]: any;
}
export default class ObjectsPool<T extends MsoObject> {
  constructor(private readonly clazz: new () => T) {}
  /**
   * We use a weak registry to ensure that duplicate objects with the same ID are not created;
   */
  private itemsById: Record<string, WeakRef<T>> = {};
  //We need this to delete entries for object which have been garbage-collected.
  private finalizationRegistry: FinalizationRegistry<string> =
    new FinalizationRegistry((id: string) => {
      delete this.itemsById[id];
    });

  public getById(id: string): T | undefined {
    const obj = this.itemsById[id]?.deref();
    return obj;
  }

  /**
   * Creates a new object if it doesn't exist in the pool with the data,
   * or updates the existing object with the new data.
   *
   * @param data
   * @returns
   */
  public createOrUpdate(data: ServerPojo): T {
    let obj = this.itemsById[data._id]?.deref();
    if (obj === undefined) {
      obj = new this.clazz();
      obj.update(data);
      this.addObject(obj);
    } else {
      obj.update(data);
    }
    return obj;
  }

  public mapCreateOrUpdate(data: ServerPojo[]) {
    return data.map((d) => this.createOrUpdate(d));
  }

  /**
   * Internal use only. Do not call manually.
   * @param obj
   * @returns
   */
  public addObject(obj: T) {
    if (!obj._id) {
      throw new Error("Cannot add object without _id to the pool.");
    }
    if (this.getById(obj._id)) {
      throw new Error(
        `Object with _id ${obj._id} is already registered. This probably means that a duplicate object was created from a publication before it managed to register.`,
      );
    }
    this.itemsById[obj._id] = new WeakRef(obj);
    this.finalizationRegistry.register(obj, obj._id);
  }
  /**
   * Internal use only. Do not call manually.
   * @param obj
   */
  public removeObject(obj: T) {
    if (!obj._id) {
      throw new Error("Cannot remove object without _id from the pool.");
    }
    delete this.itemsById[obj._id];
    this.finalizationRegistry.unregister(obj);
  }
}
