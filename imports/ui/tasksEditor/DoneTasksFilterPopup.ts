import { Component, EventEmitter, model, Output, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { CdkConnectedOverlay, CdkOverlayOrigin } from "@angular/cdk/overlay";
import { MatIcon } from "@angular/material/icon";
import * as dates from "#pomidor/util/Dates";
import { DialogButtons } from "../util/dialog/DialogButtons";
import { CursorTooltip } from "../util/CursorTooltip";

export interface DoneTasksFilter {
  fromDate: Date;
  toDate: Date;
  limit: number;
}

@Component({
  selector: "pom-done-tasks-filter-popup",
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
      class="com-patrykmalinowski-avocado-inline-button"
      cursorTooltip="Edit filter"
    >
      <mat-icon>settings</mat-icon>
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
      <div class="com-patrykmalinowski-pomidor-popup">
        <div class="rounded-sm shadow-lg p-4 min-w-80">
          <div class="com-patrykmalinowski-pomidor-form">
            @if (value() !== null) {
              <label>
                From Date:
                <input
                  type="date"
                  [value]="formatDateForInput(value().fromDate)"
                  (change)="onFromDateChange($event)"
                  class="border rounded px-2 py-1"
                />
              </label>

              <label>
                To Date:
                <input
                  type="date"
                  [value]="formatDateForInput(value().toDate)"
                  (change)="onToDateChange($event)"
                  class="border rounded px-2 py-1"
                />
              </label>

              <label>
                Limit:
                <input
                  type="number"
                  [value]="value().limit"
                  (change)="onLimitChange($event)"
                  min="1"
                  class="border rounded px-2 py-1"
                />
              </label>

              <pom-dialog-buttons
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
        fromDate: new Date(input.value),
      }));
    }
  }

  onToDateChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.value) {
      this.value.update((value) => ({
        ...value!,
        toDate: dates.makeEndOfDay(new Date(input.value)),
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
