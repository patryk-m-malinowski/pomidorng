import {
  Component,
  OnDestroy,
  OnInit,
  effect,
  inject,
  signal,
  ViewChild,
} from "@angular/core";
import { GlobalErrorDlg } from "./util/dialog/GlobalErrorDlg";
import { OfflineDlg } from "./OfflineDlg";
import PendingRequestsService from "#pomidor/client/PendingRequestsService";
import UserService from "./users/UserService";
import { NavigationEnd, Router, RouterOutlet } from "@angular/router";
import { Header } from "./header/Header";
import { CommonDialogs } from "./util/dialog/CommonDialogs";
import { CdkPortalOutlet } from "@angular/cdk/portal";
import { Subscription } from "rxjs";
import { GlobalErrorHandler } from "./GlobalErrorHandler";
import { WindowPortalService } from "./util/dialog/WindowPortalService";
import { ProgressPopupDlg } from "./util/dialog/ProgressPopupDlg";

@Component({
  selector: "pomidor-root",
  standalone: true,
  imports: [
    CdkPortalOutlet,
    RouterOutlet,
    OfflineDlg,
    Header,
    CommonDialogs,
    GlobalErrorDlg,
    ProgressPopupDlg,
  ],
  template: ` <div class="avocado-web-app flex flex-col h-screen w-screen">
    <pomidor-header
      [username]="userService.user()?.username ?? null"
      [isApp]="isApp()"
    ></pomidor-header>
    <div id="window-portal">
      @for (entry of windowPortalService.windows(); track entry.id) {
        <ng-template [cdkPortalOutlet]="entry.portal" />
      }
    </div>
    <router-outlet></router-outlet>
    <pomidor-offline-dlg></pomidor-offline-dlg>
    <pomidor-common-dialogs></pomidor-common-dialogs>
    <pomidor-global-error-dlg></pomidor-global-error-dlg>
    <pomidor-progress-popup-dlg #progressPopupDlg></pomidor-progress-popup-dlg>
  </div>`,
})
export class App implements OnInit, OnDestroy {
  protected readonly userService: UserService = inject(UserService);
  private readonly pendingRequestsService: PendingRequestsService = inject(
    PendingRequestsService,
  );
  private readonly globalErrorHandler = inject(GlobalErrorHandler);
  private readonly router = inject(Router);
  protected readonly isApp = signal<boolean>(
    this.router.url.startsWith("/pomidorapp"),
  );
  private readonly routerEventsSubscription: Subscription;

  protected readonly windowPortalService = inject(WindowPortalService);

  @ViewChild(OfflineDlg)
  protected offlineDlg!: OfflineDlg;

  @ViewChild(GlobalErrorDlg)
  protected errorDlg!: GlobalErrorDlg;

  private errorShown = false;

  private readonly showError = (error: unknown): void => {
    if (this.errorShown) return;
    if (!this.errorDlg) {
      // Dialog view not initialized yet (error during first render)
      setTimeout(() => this.showError(error), 50);
      return;
    }
    this.errorShown = true;
    this.errorDlg.open(error ?? "Unknown error");
  };

  private readonly rejectionHandler = (evt: PromiseRejectionEvent): void => {
    this.globalErrorHandler.handleError(evt.reason);
  };

  private readonly errorHandler = (evt: ErrorEvent): void => {
    this.globalErrorHandler.handleError(evt.error ?? evt.message);
  };

  constructor() {
    this.routerEventsSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.isApp.set(this.router.url.startsWith("/pomidorapp"));
      }
    });

    effect(() => {
      const offline = this.pendingRequestsService.offline();
      if (this.offlineDlg) {
        if (!offline) {
          this.offlineDlg.close();
        } else {
          this.offlineDlg.open();
        }
      }
    });
  }

  public ngOnInit(): void {
    window.addEventListener("unhandledrejection", this.rejectionHandler);
    window.addEventListener("error", this.errorHandler);
    GlobalErrorHandler.listener = this.showError;
  }

  public ngOnDestroy(): void {
    window.removeEventListener("unhandledrejection", this.rejectionHandler);
    window.removeEventListener("error", this.errorHandler);
    GlobalErrorHandler.listener = undefined;
    this.routerEventsSubscription.unsubscribe();
  }
}
