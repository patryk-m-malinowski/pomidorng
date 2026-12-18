import { CommonModule } from "@angular/common";
import { Component, signal, ViewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";

import { MatIcon } from "@angular/material/icon";
import { CursorTooltip } from "#pomidor/ui/util/CursorTooltip";
import { SelectUserDlg } from "#pomidor/ui/users/SelectUserDlg";
import { UserField } from "./UserField";
import { TASKS_CONSTANTS } from "#pomidor/common/tasks/tasksConstants";
import type { Task } from "#pomidor/common/tasks/Task";
import {
  DialogButtons,
  type ButtonKind,
} from "#pomidor/ui/util/dialog/DialogButtons";
import { SubmittableDlg } from "#pomidor/ui/util/dialog/SubmittableDlg";

export type EditTaskDlgMode = "new" | "edit";

@Component({
  selector: "pomidor-edit-task-dlg",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    SubmittableDlg,
    DialogButtons,
    UserField,
    SelectUserDlg,
    MatIcon,
    CursorTooltip,
  ],
  template: `
    <pomidor-submittable-dlg
      [title]="mode() === 'new' ? 'New Task' : 'Edit Task'"
    >
      @if (task(); as currentTask) {
        <div class="flex flex-col gap-2.5">
          <div class="pomidor-form">
            <label>
              Title:
              <input
                type="text"
                name="title"
                [maxLength]="TASKS_CONSTANTS.MAX_TITLE_LENGTH"
                required
                [(ngModel)]="currentTask.title"
              />
            </label>

            <label>
              Extended Description (optional):
              <textarea
                class="min-h-50"
                name="description"
                [maxLength]="TASKS_CONSTANTS.MAX_DESCRIPTION_LENGTH"
                [(ngModel)]="currentTask.description"
              ></textarea>
            </label>

            @if (error()) {
              <p class="avocado-error-message">
                {{ error() }}
              </p>
            }
          </div>

          @if (mode() === "edit") {
            <label class="flex gap-1 items-center">
              Created by:
              @if (currentTask.createdBy; as createdBy) {
                <pomidor-user-field [userId]="createdBy" [showIcon]="true" />
              } @else {
                <span>Unknown</span>
              }
            </label>
          }

          <div class="flex gap-1 items-center">
            Assigned to:
            <div class="flex items-center justify-start">
              <div class="flex-1">
                @if (currentTask.assignedTo; as assignedTo) {
                  <pomidor-user-field [userId]="assignedTo" [showIcon]="true" />
                } @else {
                  <span class="italic pr-1">Unassigned</span>
                }
              </div>
              <button
                class="avocado-inline-button"
                type="button"
                aria-label="Select User"
                cursorTooltip="Select User"
                (click)="selectUser(currentTask)"
              >
                <mat-icon>settings</mat-icon>
              </button>
              @if (currentTask.assignedTo) {
                <button
                  class="avocado-inline-button"
                  type="button"
                  aria-label="Unassign User"
                  cursorTooltip="Unassign User"
                  (click)="currentTask.assignedTo = null"
                >
                  <mat-icon>close</mat-icon>
                </button>
              }
            </div>
          </div>

          <pomidor-dialog-buttons
            [show]="mode() === 'new' ? ['ok', 'cancel'] : ['close']"
            (press)="onDlgButton($event)"
          ></pomidor-dialog-buttons>
        </div>
      }
    </pomidor-submittable-dlg>
    <pomidor-select-user-dlg />
  `,
})
export class EditTaskDlg {
  @ViewChild(SelectUserDlg)
  private selectUserDlg!: SelectUserDlg;

  @ViewChild(SubmittableDlg)
  private dialog!: SubmittableDlg<boolean>;

  protected readonly TASKS_CONSTANTS = TASKS_CONSTANTS;

  protected readonly mode = signal<EditTaskDlgMode>("edit");
  protected readonly task = signal<Task | null>(null);
  protected readonly error = signal("");

  public async open(mode: EditTaskDlgMode, task: Task): Promise<boolean> {
    this.error.set("");
    this.task.set(task);
    this.mode.set(mode);
    let result = await this.dialog.open();
    this.task.set(null);
    return !!result;
  }

  protected async selectUser(task: Task): Promise<void> {
    const userId = await this.selectUserDlg.open();
    if (userId) {
      task.assignedTo = userId;
    }
  }

  protected onDlgButton(btn: ButtonKind): void {
    if (btn === "cancel") {
      this.dialog.submit(false);
      return;
    }

    this.submitTask();
  }

  private submitTask(): void {
    const task = this.task();
    if (!task) {
      this.dialog.submit(false);
      return;
    }

    if (!task.title?.trim()) {
      this.error.set("Title is required");
      return;
    }

    this.dialog.submit(true);
  }
}
