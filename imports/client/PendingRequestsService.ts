import { Injectable, Signal } from "@angular/core";
import { CallTracker } from "./CallTracker";

export const REQUEST_TIMEOUT = 3000;
@Injectable({ providedIn: "root" })
export default class PendingRequestsService {
  private tracker: CallTracker = new CallTracker(REQUEST_TIMEOUT);

  constructor() {
    monkeyPatchCallAsync(this.tracker);
  }
  public get pendingRequests(): Signal<number> {
    return this.tracker.nRequests.asReadonly();
  }
  public get offline(): Signal<boolean> {
    return this.tracker.offline.asReadonly();
  }
}

function monkeyPatchCallAsync(tracker: CallTracker) {
  const impl = Meteor.callAsync;
  function newImpl(this: any): typeof Meteor.callAsync {
    tracker.beginRequest();
    const promise = impl.apply(this, arguments as any);
    promise.finally(() => tracker.endRequest());
    return promise as any;
  }
  Meteor.callAsync = newImpl as any;
}
