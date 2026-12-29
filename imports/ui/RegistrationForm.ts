import { CommonModule } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Meteor } from "meteor/meteor";
import { Router } from "@angular/router";
import USERS_CONSTANTS from "#pomidor/common/users/usersConstants";
import { CentralBox } from "./util/CentralBox";
import { PasswordEditor } from "./util/PasswordEditor";
import { StackContainer, StackPage } from "./util/StackContainer";
import { getPomidorSettings } from "#pomidor/common/getPomidorSettings";

@Component({
  selector: "pomidor-registration-form",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CentralBox,
    StackContainer,
    StackPage,
    PasswordEditor,
  ],
  template: `
    <pomidor-central-box>
      <div class="flex flex-col items-stretch gap-2">
        <h2 class="text-center font-bold">Register</h2>

        <form class="pomidor-form" ngNativeValidate (ngSubmit)="onSubmit()">
          <label>
            Username:
            <input
              type="text"
              name="username"
              autocomplete="username"
              [maxLength]="USERS_CONSTANTS.MAX_USERNAME_LENGTH"
              required
              [(ngModel)]="username"
            />
          </label>

          <label>
            Password:
            <pomidor-password-editor
              name="password"
              autocomplete="current-password"
              [maxLength]="USERS_CONSTANTS.MAX_PASSWORD_LENGTH"
              [(ngModel)]="password"
            ></pomidor-password-editor>
          </label>

          <label>
            Confirm Password:
            <pomidor-password-editor
              name="confirmPassword"
              autocomplete="current-password"
              [maxLength]="USERS_CONSTANTS.MAX_PASSWORD_LENGTH"
              [(ngModel)]="confirmPassword"
            ></pomidor-password-editor>
          </label>

          <p>By registering, please be aware that:</p>
          <ul>
            <li>
              Your username and any text you enter into the tasks will be
              publicly visible to other users. The author of this application
              accepts no responsibility for GDPR breaches or harm caused to
              users resulting from usage of this app. It is your responsibility
              that you do not enter anything confidential or inappropriate into
              this app.
            </li>
            <li>
              Your account and any other accounts you create will be deleted
              after 7 days of inactivity.
            </li>
          </ul>

          <div class="flex items-start gap-1.5">
            <input
              type="checkbox"
              name="acceptTerms"
              required
              [(ngModel)]="acceptedTerms"
            />
            <p>
              I have read and agree to the above conditions, and acknowledge the
              <a
                href="/privacy-policy"
                (click)="$event.preventDefault(); openPrivacyPolicy()"
                >privacy policy</a
              >.
            </p>
          </div>

          <pomidor-stack-container [selection]="errorMessage()">
            <pomidor-stack-page id="username-taken">
              <p class="avocado-error-message" data-testid="error-username">
                The username is already taken. Please choose a different one.
              </p>
            </pomidor-stack-page>
            <pomidor-stack-page id="passwords-do-not-match">
              <p class="avocado-error-message">Passwords do not match.</p>
            </pomidor-stack-page>
            <pomidor-stack-page id="account-limit-reached">
              <p
                data-testid="error-account-limit"
                class="avocado-error-message"
              >
                You have reached the limit of {{ accountLimit }} user accounts
                from your IP address. Please delete some of your accounts in
                order to be able to create more.
              </p>
            </pomidor-stack-page>
            <pomidor-stack-page id="unknown-error">
              <p class="avocado-error-message">
                An unknown error occurred. Please try again later.
              </p>
            </pomidor-stack-page>
          </pomidor-stack-container>

          <button
            type="submit"
            class="justify-center"
            data-testid="btn-register"
          >
            Register!
          </button>
          <button
            type="button"
            class="avocado-button-extra justify-center"
            (click)="openLogin()"
          >
            Login as existing user
          </button>
        </form>
      </div>
    </pomidor-central-box>
  `,
  host: {
    class: "h-full",
  },
})
export class RegistrationForm {
  private readonly router = inject(Router);

  protected readonly username = signal("");
  protected readonly password = signal("");
  protected readonly confirmPassword = signal("");
  protected readonly acceptedTerms = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly USERS_CONSTANTS = USERS_CONSTANTS;
  protected readonly accountLimit: number =
    getPomidorSettings().public?.users?.maxAccountsPerIp ?? 0;

  protected async onSubmit(): Promise<void> {
    this.errorMessage.set(null);

    if (this.password() !== this.confirmPassword()) {
      this.errorMessage.set("passwords-do-not-match");
      return;
    }

    const result = (await Meteor.callAsync("pomidor.users.PomidorUser.insert", {
      username: this.username(),
      password: this.password(),
      playgroundUser: false,
    })) as { error?: string } | undefined;

    if (result?.error) {
      this.errorMessage.set(result.error);
      return;
    }

    Meteor.loginWithPassword(
      { username: this.username() },
      this.password(),
      (error) => {
        if (error) {
          this.errorMessage.set("unknown-error");
        } else {
          window.setTimeout(() => void this.navigateToApp(), 100);
        }
      },
    );
  }

  private navigateToApp(): void {
    void this.router.navigateByUrl(`/pomidorapp/`);
  }

  protected openLogin(): void {
    void this.router.navigateByUrl("/");
  }

  protected openPrivacyPolicy(): void {
    void this.router.navigateByUrl("/privacy-policy");
  }
}
