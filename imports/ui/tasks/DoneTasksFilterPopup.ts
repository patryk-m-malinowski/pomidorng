import { Component, EventEmitter, Input, Output, signal } from "@angular/core";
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
      (click)="openClicked.emit()"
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
                (click)="onResetPressed()"
              >
                <mat-icon>refresh</mat-icon> Reset
              </button>

              <pomidor-dialog-buttons
                [show]="'ok,cancel'"
                (press)="onDialogButtonPressed($event)"
              />
            }
          </div>
        </div>
      </div>
    </ng-template>
  `,
})
export class DoneTasksFilterPopup {
  @Input({ required: true }) defaultFilter!: DoneTasksFilter;
  @Output() openClicked = new EventEmitter<void>();

  protected readonly open = signal(false);
  protected readonly value = signal<DoneTasksFilter | null>(null);
  private openPromise: PromiseWithResolvers<DoneTasksFilter | null> | null =
    null;

  public show(filter: DoneTasksFilter): Promise<DoneTasksFilter | null> {
    this.value.set(filter);
    this.open.set(true);
    this.openPromise = Promise.withResolvers<DoneTasksFilter | null>();
    return this.openPromise.promise;
  }

  protected submit(value: DoneTasksFilter | null): void {
    if (!this.openPromise) {
      throw new Error("No open promise. This means dialog is not open.");
    }
    this.openPromise.resolve(value);
    this.openPromise = null;
    this.open.set(false);
  }

  protected formatDateForInput(date: Date): string {
    if (!date) return "";
    return date.toISOString().split("T")[0];
  }

  protected onFromDateChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.value) {
      this.value.update((value) => ({
        ...value!,
        doneFrom: new Date(input.value),
      }));
    }
  }

  protected onToDateChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.value) {
      this.value.update((value) => ({
        ...value!,
        doneTo: dates.makeEndOfDay(new Date(input.value)),
      }));
    }
  }

  protected onLimitChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.value) {
      this.value.update((value) => ({
        ...value!,
        limit: parseInt(input.value, 10),
      }));
    }
  }

  protected onDialogButtonPressed(action: string): void {
    this.submit(action === "ok" ? this.value()! : null);
  }

  protected onResetPressed(): void {
    this.value.set(this.defaultFilter);
  }
}
