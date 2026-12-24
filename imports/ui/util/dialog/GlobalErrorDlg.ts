import { Component, ViewChild, signal } from "@angular/core";
import { getPomidorSettings } from "#pomidor/common/getPomidorSettings";
import { DialogButtons } from "./DialogButtons";
import { Window } from "./Window";

@Component({
  selector: "pomidor-global-error-dlg",
  standalone: true,
  imports: [Window, DialogButtons],
  template: `
    <pomidor-window title="Runtime Error" class="w-150" [userCloseable]="false">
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
        <pomidor-dialog-buttons
          show="ok"
          (press)="reload()"
        ></pomidor-dialog-buttons>
      </div>
    </pomidor-window>
  `,
})
export class GlobalErrorDlg {
  protected readonly email: string = getPomidorSettings().public.developer.email;
  protected readonly detail = signal("Unknown Error");

  @ViewChild(Window)
  private window?: Window;

  public open(detail: unknown): void {
    this.detail.set(GlobalErrorDlg.stringify(detail));
    this.window?.open();
  }

  protected reload(): void {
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
