import { Meteor } from "meteor/meteor";
import { tasksCollection } from "#pomidor/common/tasks/tasksCollection";
import type { Task } from "#pomidor/common/tasks/Task";
import type { ServerPojo } from "#pomidor/mso/ObjectsPool";
import { mutexPerUser } from "#pomidor/srv/util/MutexByUser";
import { TASKS_CONSTANTS } from "../../common/tasks/tasksConstants";
import { reqIsAdmin } from "../apiUtils";

function validateTask(task: Partial<Task>) {
  if (task.title && task.title.length > TASKS_CONSTANTS.MAX_TITLE_LENGTH) {
    throw new Meteor.Error(
      "title-too-long",
      "Title is too long. Maximum length is " +
        TASKS_CONSTANTS.MAX_TITLE_LENGTH +
        " characters.",
    );
  }
  if (
    task.description &&
    task.description.length > TASKS_CONSTANTS.MAX_DESCRIPTION_LENGTH
  ) {
    throw new Meteor.Error(
      "description-too-long",
      "Description is too long. Maximum length is " +
        TASKS_CONSTANTS.MAX_DESCRIPTION_LENGTH +
        " characters.",
    );
  }
}

Meteor.methods({
  /**
   * @returns The ID of the newly created task, or an error code if this failed
   */
  "pomidor.tasks.Task.insert": mutexPerUser(async function (
    task: ServerPojo,
  ): Promise<string> {
    if (!(await reqIsAdmin())) {
      const tasksFromUser = await tasksCollection
        .rawCollection()
        .countDocuments({
          createdBy: Meteor.userId()!,
        });

      if (tasksFromUser >= TASKS_CONSTANTS.MAX_TASKS_PER_USER) {
        throw new Meteor.Error(
          "task-limit-reached",
          "You have reached the limit of " +
            TASKS_CONSTANTS.MAX_TASKS_PER_USER +
            " tasks created from your account. Please delete some tasks if you want to create new ones.",
        );
      }
    }

    validateTask(task);

    task.status = "todo";
    task.createdBy = Meteor.userId()!;
    let id;
    try {
      id = await tasksCollection.insertAsync(task);
    } catch (e: any) {
      if (e.code === 11000) {
        return "idExists";
      } else {
        throw e;
      }
    }
    return id;
  }),
  "pomidor.tasks.Task.delete": async function (taskId: string): Promise<void> {
    if (!Meteor.userId()) {
      throw new Meteor.Error("not-authorized");
    }
    await tasksCollection.removeAsync(taskId);
  },
  "pomidor.tasks.Task.update": async function (
    taskId: string,
    propertyName: string,
    value: any,
  ): Promise<void> {
    if (!Meteor.userId()) {
      throw new Meteor.Error("not-authorized");
    }

    if (propertyName == "createdBy") {
      throw new Meteor.Error(
        "not-authorized",
        "You cannot change the createdBy property of a task.",
      );
    }
    validateTask({ [propertyName]: value });

    let changes = {
      [propertyName]: value,
    };
    if (propertyName === "status") {
      if (value === "done") {
        changes.completedAt = new Date();
      } else {
        changes.completedAt = null;
      }
    }

    await tasksCollection.updateAsync(taskId, {
      $set: changes,
    });
  },
});
