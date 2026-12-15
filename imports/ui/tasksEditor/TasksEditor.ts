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
import { DoneTasksFilterPopup, DoneTasksFilter } from "./DoneTasksFilterPopup";
import * as pomidorGlobals from "#pomidor/common/PomidorGlobals";
import * as dates from "#pomidor/util/Dates";

@Component({
  selector: "pom-tasks-editor",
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
      <div [hidden]="!loading()">Loading tasks...</div>
      <div [hidden]="loading()" class="flex flex-col gap-1.5 h-full">
        <div
          class="com-patrykmalinowski-avocado-toolbar flex items-center gap-1.5"
        >
          <div class="w-full max-w-sm flex-none">
            <pom-search-field
              placeholder="Search tasks"
              [value]="searchDraft()"
              (valueChange)="searchDraft.set($event)"
              (search)="searchQuery.set($event)"
              (clear)="clearSearch()"
            ></pom-search-field>
          </div>

          <button
            type="button"
            (click)="createTask()"
            [disabled]="!userService.user()"
          >
            + New Task
          </button>
        </div>

        <div class="flex-1 overflow-x-scroll w-full">
          <div class="h-full flex gap-2.5 justify-center min-w-fit">
            <pom-tasks-column
              label="To Do"
              color="var(--pomidor-color-tasks-col-todo)"
            >
              @for (task of tasksTodo(); track task._id) {
                <pom-task-box
                  [task]="task"
                  (editPressed)="openEditTask(task)"
                  (deletePressed)="deleteTask(task)"
                ></pom-task-box>
              }
            </pom-tasks-column>

            <pom-tasks-column
              label="In Progress"
              color="var(--pomidor-color-tasks-col-inprogress)"
            >
              @for (task of tasksInProgress(); track task._id) {
                <pom-task-box
                  [task]="task"
                  (editPressed)="openEditTask(task)"
                  (deletePressed)="deleteTask(task)"
                ></pom-task-box>
              }
            </pom-tasks-column>

            <pom-tasks-column
              label="Done"
              color="var(--pomidor-color-tasks-col-done)"
            >
              <div class="flex justify-start items-start gap-2 mb-1 flex-wrap">
                <small class="text-wrap flex-1">{{
                  doneTasksFilterLabel()
                }}</small>
                <pom-done-tasks-filter-popup
                  #doneTasksFilterPopup
                  (changeValue)="doneTasksFilter.set($event)"
                ></pom-done-tasks-filter-popup>
              </div>
              @for (task of tasksDone(); track task._id) {
                <pom-task-box
                  [task]="task"
                  (editPressed)="openEditTask(task)"
                  (deletePressed)="deleteTask(task)"
                ></pom-task-box>
              }
              @if (isDoneTasksLimited()) {
                <small
                  class="text-center text-gray-600 dark:text-gray-400 mt-2"
                >
                  Showing max of {{ doneTasksFilter().limit }} tasks
                </small>
              }
            </pom-tasks-column>
          </div>
        </div>
      </div>
    </div>

    <pom-edit-task-dlg #editTaskDlg></pom-edit-task-dlg>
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

  private doneTasksFilterPopup: Signal<DoneTasksFilterPopup> =
    viewChild.required(DoneTasksFilterPopup);

  readonly searchDraft = signal("");
  readonly searchQuery = signal("");
  readonly tasks = signal<Task[]>([]);
  readonly doneTasksFilter = signal<DoneTasksFilter>({
    fromDate: new Date(dates.addDays(new Date(), -30)),
    toDate: dates.makeEndOfDay(new Date()),
    limit: 50,
  });

  readonly filteredTasks = computed(() => {
    const normalizedSearch = this.searchQuery().trim().toLowerCase();
    if (!normalizedSearch) {
      return this.tasks();
    }

    return this.tasks().filter((task: Task) => {
      return (
        task.title.toLowerCase().includes(normalizedSearch) ||
        task.description.toLowerCase().includes(normalizedSearch)
      );
    });
  });

  readonly tasksTodo = computed(() => {
    return this.filteredTasks().filter((task: Task) => task.status === "todo");
  });
  readonly tasksInProgress = computed(() =>
    this.filteredTasks().filter((task: Task) => task.status === "inProgress"),
  );
  readonly tasksDone = computed(() => {
    let tasks = this.filteredTasks().filter(
      (task: Task) => task.status === "done",
    );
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
    const days = (Date.now() - filter.fromDate.getTime()) / DAY_MS;
    const fullDays = Math.floor(days);
    const isDefaultRange = dates.isToday(filter.toDate) && fullDays === 30;

    if (isDefaultRange) {
      return "Showing within last 30 days";
    }

    const toDateStr = pomidorGlobals.formatDate(filter.toDate);
    const fromDateStr = pomidorGlobals.formatDate(filter.fromDate);

    if (dates.isToday(filter.toDate)) {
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
      const filter = this.doneTasksFilter();
      this.tracker?.invalidate();
      this.doneTasksFilterPopup().setValue(filter);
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
    // Reactively fetch data from the collection
    this.tracker = Tracker.autorun(async () => {
      const filter = this.doneTasksFilter();

      let handleNotDone = Meteor.subscribe("tasks.notDone");
      let handleDone = Meteor.subscribe("tasks.done", filter);

      const pojos = tasks.find({}).fetch() as ServerPojo[];

      this.loading.set(!handleNotDone.ready() || !handleDone.ready());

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
