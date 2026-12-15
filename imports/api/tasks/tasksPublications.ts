import { Meteor } from "meteor/meteor";
import { tasks } from "#pomidor/db/tasks/TaskCollection";
import * as dates from "#pomidor/util/Dates";

export interface DoneTasksFilterParams {
  fromDate: Date;
  toDate: Date;
  limit: number;
}

Meteor.publish("tasks.notDone", function () {
  return tasks.find({
    status: { $in: ["todo", "inProgress"] },
  });
});

Meteor.publish("tasks.done", function (filterParams: DoneTasksFilterParams) {
  const fromDate = dates.makeStartOfDay(filterParams.fromDate);
  const toDate = dates.makeEndOfDay(filterParams.toDate);

  return tasks.find(
    {
      $or: [
        {
          status: "done",
          completedAt: {
            $gte: fromDate,
            $lte: toDate,
          },
        },
      ],
    },
    { limit: filterParams.limit },
  );
});
