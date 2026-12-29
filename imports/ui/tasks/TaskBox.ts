import { CommonModule } from "@angular/common";
import {
  Component,
  inject,
  Input,
  Output,
  EventEmitter,
  WritableSignal,
} from "@angular/core";
import { UserField } from "./UserField";
import { MatIcon } from "@angular/material/icon";
import UserService from "../users/UserService";

import type { Task } from "#pomidor/common/tasks/Task";
import type { PomidorUser } from "#pomidor/common/users/PomidorUser";
import { CursorTooltip } from "../util/CursorTooltip";
import CommonDialogsService from "../util/dialog/CommonDialogsService";
import * as pomidorGlobals from "#pomidor/common/pomidorGlobals";

@Component({
  selector: "pomidor-task-box",
  standalone: true,
  imports: [CommonModule, MatIcon, CursorTooltip, UserField],
  template: `
    <div class="pomidor-tasks-editor-task-box flex flex-col gap-2.5 p-2">
      <div class="flex">
        <button
          class="avocado-inline-button"
          aria-label="Move to left column"
          [disabled]="!user() || task.status === 'todo'"
          cursorTooltip="Move to left column"
          (click)="onMoveLeftPressed()"
        >
          <mat-icon>arrow_back</mat-icon>
        </button>

        <button
          class="avocado-inline-button"
          type="button"
          aria-label="Edit task"
          [disabled]="!user()"
          cursorTooltip="Edit task"
          (click)="editPressed.emit()"
        >
          <mat-icon>edit</mat-icon>
        </button>

        <button
          class="avocado-inline-button"
          type="button"
          aria-label="Delete Task"
          [disabled]="!user()"
          cursorTooltip="Delete Task"
          (click)="deletePressed.emit()"
        >
          <mat-icon>delete</mat-icon>
        </button>

        <button
          class="avocado-inline-button"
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
        <pomidor-user-field userId="{{ task.assignedTo }}"></pomidor-user-field>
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
  @Input({ required: true }) public task!: Task;
  @Output() public editPressed = new EventEmitter<void>();
  @Output() public deletePressed = new EventEmitter<void>();

  private static readonly statusOrder: Task["status"][] = [
    "todo",
    "inProgress",
    "done",
  ];
  private readonly dialogsApi = inject(CommonDialogsService);

  protected readonly user: WritableSignal<PomidorUser | null> =
    inject(UserService).user;
  protected readonly pomidorGlobals = pomidorGlobals;

  protected onMoveLeftPressed(): void {
    void this.doMoveLeftPressed();
  }

  private async doMoveLeftPressed(): Promise<void> {
    if (this.task.status === "done") {
      const confirm = await this.dialogsApi.showConfirmation(
        "Move task from done?",
        "This task has already been marked as done. Are you sure you want to change its status?",
      );
      if (!confirm) return;
    }
    const index = TaskBox.statusOrder.indexOf(this.task.status);
    const nextStatus = TaskBox.statusOrder[index - 1];
    this.task.status = nextStatus;
  }

  protected onMoveRightPressed(): void {
    this.doMoveRightPressed();
  }

  private doMoveRightPressed(): void {
    const index = TaskBox.statusOrder.indexOf(this.task.status);
    const nextStatus = TaskBox.statusOrder[index + 1];
    this.task.status = nextStatus;
  }
}
