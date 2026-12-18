import { Component, ViewChild } from "@angular/core";
import { Window } from "#pomidor/ui/util/dialog/Window";

@Component({
  selector: "pomidor-offline-dlg",
  standalone: true,
  imports: [Window],
  template: `
    <pomidor-window [userCloseable]="false" title="Connection Lost">
      <p data-testid="pomidor-offline-dlg-msg">
        Your connection to the server has been lost. This means your changes
        will not be synced and you will not see others' changes. Please check
        your internet connection and wait until you are reconnected...
      </p>
    </pomidor-window>
  `,
})
export class OfflineDlg {
  @ViewChild(Window)
  private window?: Window;

  public open(): void {
    this.window?.open();
  }

  public close(): void {
    this.window?.close();
  }
}
