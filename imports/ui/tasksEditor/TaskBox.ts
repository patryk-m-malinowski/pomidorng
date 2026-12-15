import { CommonModule } from "@angular/common";
import { Component, inject, Input } from "@angular/core";
import { UserField } from "./UserField";
import { MatIcon } from "@angular/material/icon";
import UserService from "../UserService";

import type { Task } from "#pomidor/data/tasks/Task";
import { CursorTooltip } from "../util/CursorTooltip";
import CommonDialogsService from "../util/dialog/CommonDialogsService";
import * as pomidorGlobals from "#pomidor/common/PomidorGlobals";

@Component({
  selector: "pom-task-box",
  standalone: true,
  imports: [CommonModule, MatIcon, CursorTooltip, UserField],
  template: `
    <div
      class="com-patrykmalinowski-pomidor-tasks-editor-task-box flex flex-col gap-2.5 p-2"
    >
      <div class="flex">
        <button
          class="com-patrykmalinowski-avocado-inline-button"
          aria-label="Move to left column"
          [disabled]="!user() || task.status === 'todo'"
          cursorTooltip="Move to left column"
          (click)="onMoveLeftPressed()"
        >
          <mat-icon>arrow_back</mat-icon>
        </button>

        <button
          class="com-patrykmalinowski-avocado-inline-button"
          type="button"
          aria-label="Edit task"
          [disabled]="!user()"
          cursorTooltip="Edit task"
          (click)="onEditClicked()"
        >
          <mat-icon>edit</mat-icon>
        </button>

        <button
          class="com-patrykmalinowski-avocado-inline-button"
          type="button"
          aria-label="Delete Task"
          [disabled]="!user()"
          cursorTooltip="Delete Task"
          (click)="onDeleteClicked()"
        >
          <mat-icon>delete</mat-icon>
        </button>

        <button
          class="com-patrykmalinowski-avocado-inline-button"
          type="button"
          aria-label="Move to right column"
          [disabled]="!user() || task.status === 'done'"
          cursorTooltip="Move to right column"
          (click)="onMoveRightPressed()"
        >
          <mat-icon>arrow_forward</mat-icon>
        </button>
      </div>

      <h3 class="font-bold text-xl">{{ task.title }}</h3>

      @if (task.completedAt) {
        <div class="flex items-center gap-1">
          <mat-icon>check_circle</mat-icon>
          <i>Completed on {{ pomidorGlobals.formatDate(task.completedAt) }}</i>
        </div>
      }
      @if (task.assignedTo) {
        <pom-user-field userId="{{ task.assignedTo }}"></pom-user-field>
      } @else {
        <div class="flex items-center gap-1">
          <mat-icon>account_circle</mat-icon>
          <i>Unassigned</i>
        </div>
      }

      <p class="overflow-hidden whitespace-nowrap text-ellipsis">
        {{ task.description }}
      </p>
    </div>
  `,
})
export class TaskBox {
  @Input({ required: true }) task!: Task;
  @Input({ required: true }) editTask!: (task: Task) => Promise<void>;
  @Input({ required: true }) deleteTask!: (task: Task) => void;

  static readonly statusOrder: Task["status"][] = [
    "todo",
    "inProgress",
    "done",
  ];
  readonly dialogsApi = inject(CommonDialogsService);

  readonly user = inject(UserService).user;
  readonly pomidorGlobals = pomidorGlobals;

  async onMoveLeftPressed() {
    if (this.task.status === "done") {
      let confirm = await this.dialogsApi.showConfirmation(
        "Move task from done?",
        "This task has already been marked as done. Are you sure you want to change its status?",
      );
      if (!confirm) return;
    }
    const index = TaskBox.statusOrder.indexOf(this.task.status);
    const nextStatus = TaskBox.statusOrder[index - 1];
    this.task.status = nextStatus;
  }

  onMoveRightPressed(): void {
    const index = TaskBox.statusOrder.indexOf(this.task.status);
    const nextStatus = TaskBox.statusOrder[index + 1];
    this.task.status = nextStatus;
    this.task.completedAt = new Date();
  }

  async onEditClicked(): Promise<void> {
    await this.editTask(this.task);
  }

  onDeleteClicked(): void {
    this.deleteTask(this.task);
  }
}
