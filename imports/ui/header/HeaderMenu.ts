import { CommonModule } from "@angular/common";
import { Component, model } from "@angular/core";
import { MatIcon } from "@angular/material/icon";

@Component({
  selector: "pomidor-header-menu",
  standalone: true,
  imports: [CommonModule, MatIcon],
  template: `
    <div
      class="flex lg:hidden items-center justify-center h-full"
      (click)="onClick($event)"
    >
      <mat-icon>menu</mat-icon>
    </div>
  `,
})
export class HeaderMenu {
  protected readonly open = model<boolean>(false);

  protected onClick(event: MouseEvent): void {
    if (this.open() === false) {
      event.stopPropagation(); // required for the click-away listener to work
      this.open.set(true);
    }
  }
}
