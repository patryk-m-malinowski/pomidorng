import { Component, inject, OnInit, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import UserService from "#pomidor/ui/users/UserService";
import { UserProfileEditor } from "./UserProfileEditor";

/**
 * A component that allows the user to edit their own profile.
 */
@Component({
  selector: "pomidor-my-profile-editor",
  standalone: true,
  imports: [RouterLink, UserProfileEditor],
  host: { class: "block p-2" },
  template: `
    <div class="h-full">
      @if (loading()) {
        <p>Loading...</p>
      } @else if (userService.user(); as user) {
        <pomidor-user-profile-editor [value]="user" />
      } @else {
        <p>
          You are a guest.
          <a routerLink="/">Click here to log in.</a>
        </p>
      }
    </div>
  `,
})
export class MyProfileEditor implements OnInit {
  protected readonly loading = signal(true);
  public ngOnInit(): void {
    Meteor.subscribe("pomidor.users.PomidorUser", {
      onReady: () => this.loading.set(false),
      onStop: () => this.loading.set(false),
    });
  }
  protected readonly userService = inject(UserService);
}
