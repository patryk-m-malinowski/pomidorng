import { assert } from "chai";
import { CommonModule } from "@angular/common";
import {
  AfterViewInit,
  Component,
  OnDestroy,
  OnInit,
  Signal,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { tasks } from "#pomidor/db/tasks/TaskCollection";
import { Tracker } from "meteor/tracker";

import { Task } from "#pomidor/data/tasks/Task";
import TasksService from "./TasksService";
import { TaskBox } from "#pomidor/ui/tasksEditor/TaskBox";
import { TasksColumn } from "#pomidor/ui/tasksEditor/TasksColumn";
import { SearchField } from "#pomidor/ui/util/SearchField";
import { EditTaskDlg } from "./EditTaskDlg";
import { ServerPojo } from "#pomidor/common/mso/ObjectsPool";
import CommonDialogsService from "../util/dialog/CommonDialogsService";
import UserService from "../UserService";
import ProgressPopupService from "../util/dialog/ProgressPopupService";
import { PoolFactory } from "#pomidor/common/mso/PoolFactory";
import { DoneTasksFilterPopup } from "./DoneTasksFilterPopup";
import * as pomidorGlobals from "#pomidor/common/PomidorGlobals";
import * as dates from "#pomidor/util/Dates";
import {
  DoneTasksFilter,
  TasksFilter,
} from "#pomidor/api/tasks/tasksPublications.js";

@Component({
  selector: "pomidor-tasks-editor",
  standalone: true,
  imports: [
    CommonModule,
    SearchField,
    TasksColumn,
    TaskBox,
    EditTaskDlg,
    DoneTasksFilterPopup,
  ],
  template: `
    <div class="p-1.5 h-full">
      <div class="flex flex-col gap-1.5 h-full">
        <div
          class="com-patrykmalinowski-avocado-toolbar flex items-center gap-1.5"
        >
          <div class="w-full max-w-sm flex-none">
            <pomidor-search-field
              placeholder="Search tasks"
              [value]="searchDraft()"
              (valueChange)="searchDraft.set($event)"
              (search)="searchQuery.set($event)"
              (clear)="clearSearch()"
            ></pomidor-search-field>
          </div>

          <button
            type="button"
            (click)="createTask()"
            [disabled]="!userService.user()"
          >
            + New Task
          </button>
        </div>

        <div class="flex-1 w-full">
          <div
            [hidden]="!loading()"
            class="flex items-center justify-center h-full"
          >
            Loading Tasks...
          </div>
          <div [hidden]="loading()" class="h-full w-full overflow-x-scroll">
            <div class="h-full flex gap-2.5 justify-center min-w-fit">
              <pomidor-tasks-column
                label="To Do"
                color="var(--pomidor-color-tasks-col-todo)"
              >
                @for (task of tasksTodo(); track task._id) {
                  <pomidor-task-box
                    [task]="task"
                    (editPressed)="openEditTask(task)"
                    (deletePressed)="deleteTask(task)"
                  ></pomidor-task-box>
                }
              </pomidor-tasks-column>

              <pomidor-tasks-column
                label="In Progress"
                color="var(--pomidor-color-tasks-col-inprogress)"
              >
                @for (task of tasksInProgress(); track task._id) {
                  <pomidor-task-box
                    [task]="task"
                    (editPressed)="openEditTask(task)"
                    (deletePressed)="deleteTask(task)"
                  ></pomidor-task-box>
                }
              </pomidor-tasks-column>

              <pomidor-tasks-column
                label="Done"
                color="var(--pomidor-color-tasks-col-done)"
              >
                <div class="mb-1">
                  <p class="text-sm text-wrap flex-1 flex items-center">
                    {{ doneTasksFilterLabel() }}
                    <pomidor-done-tasks-filter-popup
                      #doneTasksFilterPopup
                      (changeValue)="doneTasksFilter.set($event)"
                      (resetClicked)="
                        this.doneTasksFilterPopup().setValue(
                          this.DEFAULT_DONE_FILTER
                        )
                      "
                    ></pomidor-done-tasks-filter-popup>
                  </p>
                </div>
                @for (task of tasksDone(); track task._id) {
                  <pomidor-task-box
                    [task]="task"
                    (editPressed)="openEditTask(task)"
                    (deletePressed)="deleteTask(task)"
                  ></pomidor-task-box>
                }
                @if (isDoneTasksLimited()) {
                  <small
                    class="text-center text-gray-600 dark:text-gray-400 mt-2"
                  >
                    Showing max of {{ doneTasksFilter().limit }} tasks
                  </small>
                }
              </pomidor-tasks-column>
            </div>
          </div>
        </div>
      </div>
    </div>

    <pomidor-edit-task-dlg #editTaskDlg></pomidor-edit-task-dlg>
  `,
})
export class TasksEditor implements AfterViewInit, OnInit, OnDestroy {
  private tracker: Tracker.Computation | null = null;
  readonly loading = signal(true);

  readonly tasksService = inject(TasksService)!;
  readonly dialogsApi = inject(CommonDialogsService)!;
  readonly userService = inject(UserService)!;
  readonly progressPopupService = inject(ProgressPopupService)!;

  @ViewChild("editTaskDlg")
  private editTaskDlg!: EditTaskDlg;

  doneTasksFilterPopup: Signal<DoneTasksFilterPopup> =
    viewChild.required(DoneTasksFilterPopup);

  readonly searchDraft = signal("");
  readonly searchQuery = signal("");
  readonly tasks = signal<Task[]>([]);
  readonly DEFAULT_DONE_FILTER = {
    doneFrom: new Date(dates.addDays(new Date(), -30)),
    doneTo: dates.makeEndOfDay(new Date()),
    limit: 50,
  };
  readonly doneTasksFilter = signal<DoneTasksFilter>(this.DEFAULT_DONE_FILTER);
  readonly filter: Signal<TasksFilter> = computed(() => {
    return {
      doneFilter: this.doneTasksFilter(),
      textMatch: this.searchQuery(),
    };
  });

  readonly tasksTodo = computed(() => {
    return this.tasks().filter((task: Task) => task.status === "todo");
  });

  readonly tasksInProgress = computed(() =>
    this.tasks().filter((task: Task) => task.status === "inProgress"),
  );
  readonly tasksDone = computed(() => {
    let tasks = this.tasks().filter((task: Task) => task.status === "done");
    tasks.sort((a, b) => {
      const aDate = new Date(a.completedAt || 0).getTime();
      const bDate = new Date(b.completedAt || 0).getTime();
      return bDate - aDate;
    });
    return tasks;
  });

  readonly doneTasksFilterLabel: Signal<string> = computed(() => {
    const filter = this.doneTasksFilter();
    const DAY_MS = 24 * 60 * 60 * 1000;
    const days = (Date.now() - filter.doneFrom.getTime()) / DAY_MS;
    const fullDays = Math.floor(days);
    const isDefaultRange = dates.isToday(filter.doneTo) && fullDays === 30;

    if (isDefaultRange) {
      return "Showing within last 30 days";
    }

    const toDateStr = pomidorGlobals.formatDate(filter.doneTo);
    const fromDateStr = pomidorGlobals.formatDate(filter.doneFrom);

    if (dates.isToday(filter.doneTo)) {
      return `Showing between ${fromDateStr} and today`;
    }

    return `Showing completed between ${fromDateStr} and ${toDateStr}`;
  });

  readonly isDoneTasksLimited: Signal<boolean> = computed(() => {
    const doneTasks = this.tasksDone();
    return doneTasks.length >= this.doneTasksFilter().limit;
  });

  readonly openEditTask = async (task: Task): Promise<void> => {
    await this.tasksService.editDlg.open("edit", task);
  };

  readonly deleteTask = async (task: Task): Promise<void> => {
    if (task.status === "done") {
      let userInput = await this.dialogsApi.showPrompt(
        "Delete task",
        "This task is marked as done. Completed tasks should not be deleted and should be kept in the system for record-keeping purposes. " +
          "If you really, really believe this task was created in error and should not exist, type the text exactly 'Yes, do as I say!' (without quotes)",
      );
      if (userInput == null) return;
      if (userInput !== "Yes, do as I say!") {
        this.dialogsApi.showError("Deletion cancelled", "Incorrect text typed");
        return;
      }
      this.dialogsApi.showInfo(
        "Deletion Successful",
        "Task deleted successfully",
      );
    } else {
      let confirm = await this.dialogsApi.showConfirmation(
        "Delete Task",
        "Are you sure you want to delete this task?",
      );
      if (!confirm) {
        return;
      }
    }
    this.tasks.update((tasks: Task[]) =>
      tasks.filter((existingTask: Task) => existingTask._id !== task._id),
    );
    task.delete();
  };

  onDoneTasksFilterApplied(filter: DoneTasksFilter): void {
    this.doneTasksFilter.set(filter);
  }

  constructor() {
    if (Meteor.isAppTest) {
      const t = this;
      window.msoTestApi.tasksEditor = {
        reject: () => assert.fail("Rejected"),
        get tasks() {
          return t.tasks();
        },
        getTasksSerialized: () => {
          return this.tasks().map((task) => task.serialize());
        },
        registerTask: async () => {
          const task = new Task();
          task.title = "Test Task";
          await task.register();
        },
      };
    }
    // Reactively invalidate the tracker when the done tasks filter changes
    effect(() => {
      const filter = this.filter();
      this.tracker?.invalidate();
      this.doneTasksFilterPopup().setValue(filter.doneFilter);
    });
  }

  clearSearch(): void {
    this.searchDraft.set("");
    this.searchQuery.set("");
  }

  async createTask(): Promise<void> {
    let task = new Task();
    let okPressed = await this.tasksService.editDlg.open("new", task);
    if (okPressed) {
      let progressTask = this.progressPopupService.addTask("Creating task...");
      await task.register();
      progressTask.finish();
    }
  }

  ngAfterViewInit(): void {
    this.tasksService.registerHost(this.editTaskDlg);
  }
  ngOnInit(): void {
    this.tracker = Tracker.autorun(async () => {
      let handle = Meteor.subscribe("pomidor.tasks.Task", this.filter());
      const pojos = tasks.find({}).fetch() as ServerPojo[];
      this.loading.set(!handle.ready());
      this.tasks.set(
        PoolFactory.instance.getPool(Task).mapCreateOrUpdate(pojos),
      );
    });
  }
  ngOnDestroy(): void {
    if (this.tracker) {
      this.tracker.stop();
      this.tracker = null;
    }
  }
}
