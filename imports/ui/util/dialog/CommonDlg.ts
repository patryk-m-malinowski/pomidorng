import { Component, Input, signal, ViewChild } from "@angular/core";
import { ButtonKind, DialogButtons } from "./DialogButtons";
import { SubmittableDlg } from "./SubmittableDlg";

@Component({
  selector: "pomidor-common-dlg",
  standalone: true,
  imports: [SubmittableDlg, DialogButtons],
  template: `
    <pomidor-submittable-dlg [title]="title()">
      <div class="flex flex-col gap-1.5">
        <div class="flex gap-2.5 items-start">
          <span class="material-icons text-2xl border-2 rounded-full">{{
            icon
          }}</span>
          <p class="max-w-lg">{{ message() }}</p>
        </div>
        <pomidor-dialog-buttons
          [show]="buttons"
          (press)="onPress($event)"
        ></pomidor-dialog-buttons>
      </div>
    </pomidor-submittable-dlg>
  `,
})
export class CommonDlg {
  @Input() public buttons: ButtonKind[] | string = "ok";
  @Input() public icon = "info";

  @ViewChild(SubmittableDlg)
  private dialog?: SubmittableDlg<ButtonKind>;

  protected title = signal("");
  protected message = signal("");

  public open(title: string, message: string): Promise<ButtonKind | null> {
    this.title.set(title);
    this.message.set(message);
    return this.dialog?.open() ?? Promise.resolve(null);
  }

  protected onPress(btn: ButtonKind): void {
    this.dialog?.submit(btn);
  }
}
