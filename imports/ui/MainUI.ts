import { CdkPortal } from "@angular/cdk/portal";
import { CommonModule } from "@angular/common";
import {
  Component,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
  model,
} from "@angular/core";
import { MatIcon } from "@angular/material/icon";
import { NavigationEnd, Router } from "@angular/router";
import { filter } from "rxjs/operators";
import { HeaderPortalService } from "#pomidor/ui/header/HeaderPortalService";
import { HeaderMenu } from "#pomidor/ui/header/HeaderMenu";
import { HeaderTabs } from "#pomidor/ui/header/HeaderTabs";
import type { Page } from "#pomidor/ui/header/Page";
import { TasksEditor } from "#pomidor/ui/tasks/TasksEditor";
import { MyProfileEditor } from "#pomidor/ui/users/MyProfileEditor";
import { UsersEditor } from "#pomidor/ui/users/UsersEditor";

@Component({
  selector: "pomidor-main-ui",
  standalone: true,
  imports: [CommonModule, CdkPortal, HeaderTabs, HeaderMenu, MatIcon],
  host: {
    class: "h-full min-h-0",
  },
  template: `
    @for (pageEntry of pageEntries; track pageEntry[0]) {
      <div
        [hidden]="pageEntry[0] !== selectedPage()"
        class="pomidor-page h-full"
      >
        <ng-container
          *ngComponentOutlet="pageEntry[1].component"
        ></ng-container>
      </div>
    }

    <ng-template cdkPortal #rightPortal="cdkPortal">
      <div class="hidden lg:block h-full">
        <pomidor-header-tabs
          [pages]="pages"
          [(selectedPage)]="selectedPage"
        ></pomidor-header-tabs>
      </div>

      <div class="flex lg:hidden items-center justify-center h-full">
        <pomidor-header-menu [(open)]="isMenuOpen"></pomidor-header-menu>
      </div>
    </ng-template>

    <ng-template cdkPortal #menuPortal="cdkPortal">
      @if (isMenuOpen()) {
        <div
          style="position: absolute; z-index: 1000"
          (click)="isMenuOpen.set(false)"
        >
          <div class="pomidor-popup">
            <div class="pomidor-headermenu w-screen">
              @for (pageEntry of pageEntries; track pageEntry[0]) {
                <div
                  class="pomidor-headermenu__tab-button flex w-full items-center justify-center gap-1 p-1"
                  [class.pomidor-headermenu__tab-button--selected]="
                    pageEntry[0] === selectedPage()
                  "
                  (click)="onSelectPageFromMenu(pageEntry[0])"
                >
                  <mat-icon>{{ pageEntry[1].icon }}</mat-icon>
                  <p>{{ pageEntry[1].title }}</p>
                </div>
              }
            </div>
          </div>
        </div>
      }
    </ng-template>
  `,
})
export class MainUI implements OnInit, OnDestroy {
  private readonly headerPortalService = inject(HeaderPortalService);
  private readonly router = inject(Router);

  protected readonly selectedPage = model<string>("tasks");
  protected readonly isMenuOpen = model<boolean>(false);
  private onWindowClicked?: () => void;
  protected readonly pages: Record<string, Page> = {
    tasks: {
      title: "Tasks",
      icon: "list",
      component: TasksEditor,
    },
    users: {
      title: "Users",
      icon: "admin_panel_settings",
      component: UsersEditor,
    },
    me: {
      title: "Me",
      icon: "account_circle",
      component: MyProfileEditor,
    },
  };

  protected get pageEntries(): [string, Page][] {
    return Object.entries(this.pages) as [string, Page][];
  }

  constructor() {
    this.selectedPage.subscribe((pageId) => {
      const currentPath = this.router.url.split("?")[0];
      const expectedPath = `/pomidorapp/${pageId}`;

      if (!this.pages[pageId]) {
        return;
      }

      window.localStorage.setItem("pomidor.selectedPage", pageId);

      // Sub-routes such as /pomidorapp/users/:id still belong to the page
      if (
        currentPath !== expectedPath &&
        !currentPath.startsWith(expectedPath + "/")
      ) {
        void this.router.navigateByUrl(expectedPath);
      }
    });

    this.syncSelectedPage();

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.syncSelectedPage());
  }

  public ngOnInit(): void {
    this.onWindowClicked = () => {
      if (this.isMenuOpen()) {
        this.isMenuOpen.set(false);
      }
    };
    window.addEventListener("click", this.onWindowClicked);
  }
  /**
   * @implements OnDestroy
   */
  public ngOnDestroy(): void {
    if (this.onWindowClicked) {
      window.removeEventListener("click", this.onWindowClicked);
      this.onWindowClicked = undefined;
    }
    this.headerPortalService.rightPortal.set(null);
    this.headerPortalService.menuPortal.set(null);
  }

  @ViewChild("rightPortal")
  protected set rightPortal(portal: CdkPortal | undefined) {
    this.headerPortalService.rightPortal.set(portal ?? null);
  }

  @ViewChild("menuPortal")
  protected set menuPortal(portal: CdkPortal | undefined) {
    this.headerPortalService.menuPortal.set(portal ?? null);
  }

  protected onSelectPageFromMenu(pageId: string): void {
    this.isMenuOpen.set(false);
    this.selectedPage.set(pageId);
  }

  /**
   * Copies the value from the URL into this component's selectedPage signal.
   * @returns void
   */
  private syncSelectedPage(): void {
    const nextPage = this.getPageFromPathname(this.router.url);

    if (!nextPage) {
      const fallbackPage =
        window.localStorage.getItem("pomidor.selectedPage") ?? "tasks";
      this.selectedPage.set(fallbackPage);
      return;
    }

    this.selectedPage.set(nextPage);
  }

  private getPageFromPathname(pathname: string): string | null {
    const match = pathname.match(/^\/pomidorapp\/([^/]+)/);
    const page = match?.[1] ?? "";

    if (!Object.keys(this.pages).includes(page)) {
      return null;
    }

    return page;
  }
}
