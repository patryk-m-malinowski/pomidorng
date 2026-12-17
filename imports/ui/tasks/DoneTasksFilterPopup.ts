import { Component, EventEmitter, model, Output, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { CdkConnectedOverlay, CdkOverlayOrigin } from "@angular/cdk/overlay";
import { MatIcon } from "@angular/material/icon";
import * as dates from "#pomidor/common/util/dates";
import { DialogButtons } from "../util/dialog/DialogButtons";
import { CursorTooltip } from "../util/CursorTooltip";
import { DoneTasksFilter } from "#pomidor/srv/tasks/tasksPublications";

@Component({
  selector: "pomidor-done-tasks-filter-popup",
  standalone: true,
  imports: [
    CommonModule,
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    MatIcon,
    DialogButtons,
    CursorTooltip,
  ],
  template: `
    <button
      type="button"
      cdkOverlayOrigin
      #filterOrigin="cdkOverlayOrigin"
      (click)="open.set(!open())"
      class="com-patrykmalinowski-avocado-inline-button inline-flex items-center italic gap-0"
      style="font-size: inherit; color: inherit"
      cursorTooltip="Edit filter"
    >
      <mat-icon style="font-size: inherit; height: auto;">settings</mat-icon>
      Change...
    </button>

    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="filterOrigin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayHasBackdrop]="true"
      cdkConnectedOverlayBackdropClass="cdk-overlay-transparent-backdrop"
      [cdkConnectedOverlayOffsetY]="8"
      (backdropClick)="open.set(false)"
    >
      <div class="pomidor-popup">
        <div class="rounded-sm shadow-lg p-4 min-w-80">
          <div class="pomidor-form">
            @if (value() !== null) {
              @let value = this.value()!;
              <h3>Filter</h3>
              <label>
                From Date:
                <input
                  type="date"
                  [value]="formatDateForInput(value.doneFrom)"
                  (change)="onFromDateChange($event)"
                  class="border rounded px-2 py-1"
                />
              </label>

              <label>
                To Date:
                <input
                  type="date"
                  [value]="formatDateForInput(value.doneTo)"
                  (change)="onToDateChange($event)"
                  class="border rounded px-2 py-1"
                />
              </label>

              <label>
                Limit:
                <input
                  type="number"
                  [value]="value.limit"
                  (change)="onLimitChange($event)"
                  min="1"
                  class="border rounded px-2 py-1"
                />
              </label>
              <button
                class="max-w-fit"
                type="button"
                (click)="this.resetClicked.emit()"
              >
                <mat-icon>refresh</mat-icon> Reset
              </button>

              <pomidor-dialog-buttons
                [show]="'ok,cancel'"
                (press)="onDialogClick($event)"
              />
            }
          </div>
        </div>
      </div>
    </ng-template>
  `,
})
export class DoneTasksFilterPopup {
  readonly open = signal(false);
  readonly value = signal<DoneTasksFilter | null>(null);

  @Output() changeValue = new EventEmitter<DoneTasksFilter>();
  @Output() resetClicked = new EventEmitter<void>();

  public setValue(value: DoneTasksFilter): void {
    this.value.set(value);
  }

  formatDateForInput(date: Date): string {
    if (!date) return "";
    return date.toISOString().split("T")[0];
  }

  onFromDateChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.value) {
      this.value.update((value) => ({
        ...value!,
        doneFrom: new Date(input.value),
      }));
    }
  }

  onToDateChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.value) {
      this.value.update((value) => ({
        ...value!,
        doneTo: dates.makeEndOfDay(new Date(input.value)),
      }));
    }
  }

  onLimitChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.value) {
      this.value.update((value) => ({
        ...value!,
        limit: parseInt(input.value, 10),
      }));
    }
  }

  onCancel(): void {
    this.open.set(false);
  }

  onApply(): void {
    this.changeValue.emit(this.value()!);
    this.open.set(false);
  }

  onDialogClick(action: string): void {
    if (action === "ok") {
      this.onApply();
    } else if (action === "cancel") {
      this.onCancel();
    }
  }
}
