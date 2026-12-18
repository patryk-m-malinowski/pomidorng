import { Injectable, signal } from "@angular/core";
import { CdkPortal } from "@angular/cdk/portal";

@Injectable({ providedIn: "root" })
export class HeaderPortalService {
  public readonly rightPortal = signal<CdkPortal | null>(null);
  public readonly menuPortal = signal<CdkPortal | null>(null);
}
