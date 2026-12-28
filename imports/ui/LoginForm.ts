import { CommonModule } from "@angular/common";
import { Component, effect, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Meteor } from "meteor/meteor";
import { Router } from "@angular/router";
import UserService from "./users/UserService";
import { CentralBox } from "./util/CentralBox";
import { PasswordEditor } from "./util/PasswordEditor";
import { StackContainer, StackPage } from "./util/StackContainer";

@Component({
  selector: "pomidor-login-form",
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
        <h2 class="text-center font-bold">Welcome to Pomidor!</h2>
        <p>
          New here? Read the
          <a
            href="/introduction"
            (click)="$event.preventDefault(); openIntroduction()"
            >introduction</a
          >.
        </p>

        <div>
          @if (userService.user(); as currentUser) {
            <label class="flex gap-1 items-center">
              <input
                type="radio"
                name="login-method"
                [checked]="loginMethod() === 'continue'"
                (change)="loginMethod.set('continue')"
              />
              Continue as {{ currentUser.username }}
            </label>
          }

          <label class="flex gap-1 items-center">
            <input
              type="radio"
              name="login-method"
              [checked]="loginMethod() === 'guest'"
              (change)="loginMethod.set('guest')"
            />
            Log in as guest
          </label>

          <label class="flex gap-1 items-center">
            <input
              type="radio"
              name="login-method"
              [checked]="loginMethod() === 'user'"
              (change)="loginMethod.set('user')"
            />
            Log in with account
          </label>
        </div>

        <pomidor-stack-container [selection]="loginMethod()">
          <pomidor-stack-page id="continue">
            <button
              type="button"
              (click)="navigateToApp()"
              class="justify-center w-full"
            >
              Continue
            </button>
          </pomidor-stack-page>

          <pomidor-stack-page id="user">
            <form class="pomidor-form" ngNativeValidate (ngSubmit)="onSubmit()">
              <label>
                Username:
                <input
                  type="text"
                  name="username"
                  autocomplete="username"
                  [(ngModel)]="username"
                  required
                />
              </label>

              <label>
                Password:
                <pomidor-password-editor
                  name="password"
                  autocomplete="current-password"
                  [(ngModel)]="password"
                ></pomidor-password-editor>
              </label>

              <pomidor-stack-container [selection]="errorMessage()">
                <pomidor-stack-page id="invalid-username-password">
                  <p class="avocado-error-message">
                    The account matching the username and password does not
                    exist. Please make sure you've entered the details
                    correctly.
                  </p>
                </pomidor-stack-page>
                <pomidor-stack-page id="unknown-error">
                  <p class="avocado-error-message">
                    An unknown error occurred. Please try again later.
                  </p>
                </pomidor-stack-page>
              </pomidor-stack-container>

              <button class="justify-center" type="submit">Log In</button>
              <button
                type="button"
                data-testid="create-account-button"
                class="avocado-button-extra justify-center"
                (click)="openRegister()"
              >
                Create Account
              </button>
            </form>
          </pomidor-stack-page>

          <pomidor-stack-page id="guest">
            <div class="flex flex-col gap-2">
              <p>
                You will be able to view the data but you won't be able to make
                any changes. If you want to make changes, please create an
                account (no personal information required).
              </p>
              <button
                type="button"
                (click)="onGuestLogin()"
                class="justify-center"
              >
                Log In
              </button>
            </div>
          </pomidor-stack-page>
        </pomidor-stack-container>
      </div>
    </pomidor-central-box>
  `,
  host: {
    class: "h-full",
  },
})
export class LoginForm {
  protected readonly userService = inject(UserService);
  private readonly router = inject(Router);

  protected readonly username = signal("");
  protected readonly password = signal("");
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly loginMethod = signal<"continue" | "user" | "guest">(
    "continue",
  );

  constructor() {
    effect(() => {
      const currentUser = this.userService.user();
      this.loginMethod.set(currentUser ? "continue" : "user");
    });
  }

  protected navigateToApp(): void {
    const page = window.localStorage.getItem("pomidor.selectedPage") ?? "tasks";
    this.router.navigateByUrl(`/pomidorapp/${page}`);
  }

  protected async onSubmit(): Promise<void> {
    this.errorMessage.set(null);

    const loginError = await new Promise<boolean>((resolve) => {
      Meteor.loginWithPassword(
        { username: this.username() },
        this.password(),
        (error) => {
          resolve(!!error);
        },
      );
    });

    if (loginError) {
      this.errorMessage.set("invalid-username-password");
    } else {
      this.navigateToApp();
    }
  }

  protected onGuestLogin(): void {
    Meteor.logout(() => this.navigateToApp());
  }

  protected openRegister(): void {
    this.router.navigateByUrl("/register");
  }

  protected openIntroduction(): void {
    this.router.navigateByUrl("/introduction");
  }
}
