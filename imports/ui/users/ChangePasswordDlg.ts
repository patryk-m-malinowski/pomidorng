import { Component, Input, signal, ViewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { PasswordEditor } from "#pomidor/ui/util/PasswordEditor";
import { DialogButtons } from "#pomidor/ui/util/dialog/DialogButtons";
import { StackContainer, StackPage } from "#pomidor/ui/util/StackContainer";
import { SubmittableDlg } from "#pomidor/ui/util/dialog/SubmittableDlg";

export interface ChangePasswordResult {
  currentPassword: string;
  newPassword: string;
}

@Component({
  selector: "pomidor-change-password-dlg",
  standalone: true,
  imports: [
    FormsModule,
    SubmittableDlg,
    DialogButtons,
    PasswordEditor,
    StackContainer,
    StackPage,
  ],
  template: `
    <pomidor-submittable-dlg title="Change Password">
      <form ngNativeValidate class="pomidor-form" (ngSubmit)="onSubmit()">
        <input
          hidden
          readonly
          autocomplete="username"
          name="username"
          [value]="username"
        />
        @if (!isAdmin) {
          <label>
            Current Password:
            <pomidor-password-editor
              name="currentPassword"
              autocomplete="current-password"
              [(ngModel)]="currentPassword"
            />
          </label>
        }
        <label>
          New Password:
          <pomidor-password-editor
            name="newPassword"
            autocomplete="new-password"
            [(ngModel)]="password"
          />
        </label>
        <label>
          Confirm Password:
          <pomidor-password-editor
            name="confirmPassword"
            autocomplete="new-password"
            [(ngModel)]="confirmPassword"
          />
        </label>
        <pomidor-stack-container [selection]="errorMessage()">
          <pomidor-stack-page id="passwords-do-not-match">
            <p class="avocado-error-message">Passwords do not match.</p>
          </pomidor-stack-page>
        </pomidor-stack-container>
        <pomidor-dialog-buttons
          [show]="['ok', 'cancel']"
          (press)="onDlgButton($event)"
        ></pomidor-dialog-buttons>
      </form>
    </pomidor-submittable-dlg>
  `,
})
export class ChangePasswordDlg {
  @Input() public isAdmin = false;
  @Input() public username = "";

  @ViewChild(SubmittableDlg)
  private dialog!: SubmittableDlg<ChangePasswordResult>;

  protected readonly errorMessage = signal("");
  protected readonly password = signal("");
  protected readonly currentPassword = signal("");
  protected readonly confirmPassword = signal("");

  public open(): Promise<ChangePasswordResult | null> {
    this.errorMessage.set("");
    this.currentPassword.set("");
    this.password.set("");
    this.confirmPassword.set("");
    return this.dialog.open();
  }

  protected onDlgButton(btn: string): void {
    if (btn === "cancel") {
      this.dialog.submit(null);
    }
  }

  protected onSubmit(): void {
    if (this.password() !== this.confirmPassword()) {
      this.errorMessage.set("passwords-do-not-match");
      return;
    }
    this.dialog.submit({
      currentPassword: this.currentPassword(),
      newPassword: this.password(),
    });
  }
}
