import { Component, inject, signal } from "@angular/core";
import { CdkConnectedOverlay, CdkOverlayOrigin } from "@angular/cdk/overlay";
import ThemeService, {
  THEMES,
  type ThemeId,
} from "#pomidor/client/ThemeService";
import { MatIcon } from "@angular/material/icon";

@Component({
  selector: "pomidor-theme-selector",
  standalone: true,
  imports: [MatIcon, CdkConnectedOverlay, CdkOverlayOrigin],
  template: `
    <div
      cdkOverlayOrigin
      #themeSelectorOrigin="cdkOverlayOrigin"
      class="pomidor-header-theme-selector cursor-pointer flex flex-col justify-center"
      (click)="open.set(!open())"
    >
      <mat-icon>{{ THEMES[themeService.activeTheme()].icon }}</mat-icon>
    </div>

    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="themeSelectorOrigin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayHasBackdrop]="true"
      cdkConnectedOverlayBackdropClass="cdk-overlay-transparent-backdrop"
      [cdkConnectedOverlayOffsetY]="8"
      (backdropClick)="open.set(false)"
    >
      <div class="pomidor-popup">
        <div class="pomidor-selectable-menu rounded-sm shadow-lg">
          @for (themeId of themeIds; track themeId) {
            <div
              class="pomidor-selectable-menu__item"
              [class.pomidor-selectable-menu__item--selected]="
                themeId === themeService.userChoice()
              "
              (click)="selectTheme(themeId)"
            >
              <div class="flex items-center gap-1">
                <mat-icon>{{ THEMES[themeId].icon }}</mat-icon>
                <span>{{ THEMES[themeId].title }}</span>
              </div>
            </div>
          }
        </div>
      </div>
    </ng-template>
  `,
})
export class ThemeSelector {
  protected readonly THEMES = THEMES;
  protected readonly themeService = inject(ThemeService);
  protected readonly themeIds = Object.keys(THEMES) as ThemeId[];

  protected readonly open = signal(false);

  protected selectTheme(themeId: ThemeId): void {
    this.themeService.userChoice.set(themeId);
    this.open.set(false);
  }
}
