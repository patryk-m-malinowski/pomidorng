import { Component, signal, ViewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { USERS_CONSTANTS } from "#pomidor/common/users/usersConstants";
import { PasswordEditor } from "#pomidor/ui/util/PasswordEditor";
import { DialogButtons } from "#pomidor/ui/util/dialog/DialogButtons";
import { StackContainer, StackPage } from "#pomidor/ui/util/StackContainer";
import { SubmittableDlg } from "#pomidor/ui/util/dialog/SubmittableDlg";

/**
 * A dialog that allows the user to create a new user.
 */
@Component({
  selector: "pomidor-new-user-dlg",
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
    <pomidor-submittable-dlg title="New User">
      <form
        ngNativeValidate
        class="pomidor-form flex flex-col gap-1.5 max-w-96"
        (ngSubmit)="onSubmit()"
      >
        <label>
          Username:
          <input
            type="text"
            name="username"
            autocomplete="username"
            required
            [maxLength]="USERS_CONSTANTS.MAX_USERNAME_LENGTH"
            [(ngModel)]="username"
          />
        </label>
        <label>
          Password:
          <pomidor-password-editor
            name="password"
            autocomplete="new-password"
            [maxLength]="USERS_CONSTANTS.MAX_PASSWORD_LENGTH"
            [(ngModel)]="password"
          />
        </label>
        <label>
          Confirm Password:
          <pomidor-password-editor
            name="confirmPassword"
            autocomplete="new-password"
            [maxLength]="USERS_CONSTANTS.MAX_PASSWORD_LENGTH"
            [(ngModel)]="confirmPassword"
          />
        </label>
        <pomidor-stack-container [selection]="errorMessage()">
          <pomidor-stack-page id="passwords-do-not-match">
            <p class="avocado-error-message">Passwords do not match.</p>
          </pomidor-stack-page>
          <pomidor-stack-page id="username-taken">
            <p class="avocado-error-message">
              The username is already taken. Please choose a different one.
            </p>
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
export class NewUserDialog {
  @ViewChild(SubmittableDlg)
  private dialog!: SubmittableDlg<string>;

  protected readonly USERS_CONSTANTS = USERS_CONSTANTS;

  protected readonly username = signal("");
  protected readonly password = signal("");
  protected readonly confirmPassword = signal("");
  protected readonly errorMessage = signal("");

  /**
   * @returns The user ID if one was created, null if not
   */
  public async open(): Promise<string | null> {
    this.username.set("");
    this.password.set("");
    this.confirmPassword.set("");
    this.errorMessage.set("");
    return await this.dialog.open();
  }

  protected onDlgButton(btn: string): void {
    if (btn === "cancel") {
      this.dialog.submit(null);
    }
  }

  protected async onSubmit(): Promise<void> {
    if (this.password() !== this.confirmPassword()) {
      this.errorMessage.set("passwords-do-not-match");
      return;
    }

    const result = (await Meteor.callAsync("pomidor.users.PomidorUser.insert", {
      username: this.username(),
      password: this.password(),
      playgroundUser: true,
    })) as { error?: string; userId?: string };
    if (result.error) {
      this.errorMessage.set(result.error);
      return;
    }
    this.dialog.submit(result.userId ?? null);
  }
}
