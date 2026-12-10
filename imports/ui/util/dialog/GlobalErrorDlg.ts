import { Component, ViewChild, signal } from "@angular/core";
import { getPomidorSettings } from "#pomidor/common/PomidorSettings";
import { DialogButtons } from "./DialogButtons";
import { Window } from "./Window";

@Component({
  selector: "pom-meteor-error-dlg", //!todo rename to global
  standalone: true,
  imports: [Window, DialogButtons],
  template: `
    <pom-window title="Runtime Error" class="w-150" [userCloseable]="false">
      <div class="pomidor-global-error-dlg flex flex-col gap-1.5">
        <div class="flex gap-2">
          <span class="material-icons text-2xl">cancel</span>
          <p class="pomidor-global-error-dlg__msg">
            We're sorry, but an unrecoverable error has occurred in the
            application, causing it to crash. If the problem persists, please
            report it to the developer (<a
              class="select-text"
              [href]="'mailto:' + email"
              >{{ email }}</a
            >), quoting the information below:
          </p>
        </div>
        <textarea
          data-testid="error-detail"
          class="pomidor-global-error-dlg__detail min-h-100"
          readonly
          [value]="detail()"
        ></textarea>
        <pom-dialog-buttons show="ok" (press)="reload()"></pom-dialog-buttons>
      </div>
    </pom-window>
  `,
})
export class GlobalErrorDlg {
  readonly email = getPomidorSettings().public.developer.email;
  readonly detail = signal("Unknown Error");

  @ViewChild(Window)
  private window?: Window;

  open(detail: unknown): void {
    this.detail.set(GlobalErrorDlg.stringify(detail));
    this.window?.open();
  }

  reload(): void {
    document.location.href = document.location.href;
  }

  private static stringify(detail: unknown): string {
    if (detail instanceof Error) {
      return detail.stack ?? `${detail.name}: ${detail.message}`;
    }
    if (typeof detail === "string") {
      return detail;
    }
    try {
      return JSON.stringify(detail, null, 2) ?? String(detail);
    } catch {
      return String(detail);
    }
  }
}
