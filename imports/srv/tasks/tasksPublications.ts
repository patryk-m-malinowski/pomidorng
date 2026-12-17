import { Meteor } from "meteor/meteor";
import { tasksCollection } from "#pomidor/common/tasks/tasksCollection";
import * as dates from "#pomidor/common/util/dates";

export interface TasksFilter {
  textMatch?: string;
  doneFilter: DoneTasksFilter;
}

export interface DoneTasksFilter {
  doneFrom: Date;
  doneTo: Date;
  limit: number;
  textMatch?: string;
}

if (Meteor.isServer) {
  Meteor.publish("pomidor.tasks.Task", function (filterParams: TasksFilter) {
    const doneFrom = dates.makeStartOfDay(filterParams.doneFilter.doneFrom);
    const doneTo = dates.makeEndOfDay(filterParams.doneFilter.doneTo);

    let textFilter;

    if (filterParams.textMatch) {
      //@ts-ignore because Meteor's TypeScript complains and it won't let you set compilerOptions.lib to anything newer than ES2024 in tsconfig.json
      //remove this once it's possible
      const sanitized = RegExp.escape(filterParams.textMatch);
      const regex = { $regex: sanitized, $options: "i" };
      textFilter = { $or: [{ title: regex }, { description: regex }] };
    }

    const query = {
      $and: [
        {
          $or: [
            {
              status: "done",
              completedAt: {
                $gte: doneFrom,
                $lte: doneTo,
              },
            },
            {
              status: { $ne: "done" },
            },
          ],
        },
        ...(textFilter ? [textFilter] : []),
      ],
    };
    return tasksCollection.find(query, {
      limit: filterParams.doneFilter.limit,
    });
  });
}
