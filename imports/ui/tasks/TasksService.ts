import { Injectable } from "@angular/core";

import type { Task } from "#pomidor/common/tasks/Task";
import { EditTaskDlg, type EditTaskDlgMode } from "./EditTaskDlg";

@Injectable({ providedIn: "root" })
export default class TasksService {
  public editDlg!: EditTaskDlg;

  /**
   * Internal use only
   */
  public registerHost(host: EditTaskDlg): void {
    this.editDlg = host;
  }
}
