import { Component, Input, ViewChild } from "@angular/core";
import { Window } from "./Window";

@Component({
  selector: "pomidor-submittable-dlg",
  standalone: true,
  imports: [Window],
  template: `
    <pomidor-window [title]="title" (onClose)="onWindowClose()">
      <ng-content></ng-content>
    </pomidor-window>
  `,
})
export class SubmittableDlg<T = unknown> {
  @Input() public title = "";

  @ViewChild(Window)
  private window?: Window;

  private resolveOpen: ((result: T | null) => void) | null = null;

  public open(): Promise<T | null> {
    this.window!.open();
    return new Promise<T | null>((resolve) => {
      this.resolveOpen = resolve;
    });
  }

  public submit(result: T | null): void {
    if (!this.resolveOpen) {
      throw new Error("Dialog is not open.");
    }

    const resolve = this.resolveOpen;
    this.resolveOpen = null;
    resolve(result);
    this.window?.close();
  }

  public onWindowClose(): void {
    if (this.resolveOpen) {
      this.submit(null);
    }
  }
}
