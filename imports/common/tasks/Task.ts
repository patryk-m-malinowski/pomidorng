import MsoObject from "#pomidor/mso/MsoObject";

@MsoObject.Class({
  namespace: "pomidor.tasks",
  collectionName: "tasks.Task",
})
export class Task extends MsoObject {
  //ID of user who created the task
  @MsoObject.Property({ init: null })
  declare public createdBy: string;
  //ID of user who is assigned to the task
  @MsoObject.Property({ init: null })
  declare public assignedTo: string | null;
  @MsoObject.Property({ init: "" })
  declare public title: string;
  @MsoObject.Property({ init: "" })
  declare public description: string;
  @MsoObject.Property({ init: "todo" })
  declare public status: "todo" | "inProgress" | "done";
  @MsoObject.Property({ init: null })
  declare public completedAt: Date | null;
}
