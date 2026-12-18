import { Component, Input, signal, ViewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DialogButtons } from "./DialogButtons";
import { SubmittableDlg } from "./SubmittableDlg";

@Component({
  selector: "pomidor-prompt-dlg",
  standalone: true,
  imports: [SubmittableDlg, DialogButtons, FormsModule],
  template: `
    <pomidor-submittable-dlg [title]="title()">
      <form
        class="pomidor-form flex flex-col gap-1.5"
        ngNativeValidate
        (submit)="onSubmit($event)"
      >
        <p class="max-w-lg">{{ message() }}</p>
        <input
          type="text"
          name="value"
          [(ngModel)]="value"
          [attr.maxlength]="maxLength ?? null"
          required
        />
        <pomidor-dialog-buttons
          [show]="['ok', 'cancel']"
          (cancel)="onCancel()"
        ></pomidor-dialog-buttons>
      </form>
    </pomidor-submittable-dlg>
  `,
})
export class PromptDlg {
  @Input() public maxLength?: number;

  @ViewChild(SubmittableDlg)
  private dialog?: SubmittableDlg<string>;

  protected readonly title = signal("Prompt");
  protected readonly message = signal("Enter a value:");
  protected readonly value = signal("");

  public open(
    title: string,
    message: string,
    defaultValue?: string,
  ): Promise<string | null> {
    this.title.set(title);
    this.message.set(message);
    this.value.set(defaultValue ?? "");
    return this.dialog?.open() ?? Promise.resolve(null);
  }

  protected onCancel(): void {
    this.dialog?.submit(null);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.dialog?.submit(this.value());
  }
}
