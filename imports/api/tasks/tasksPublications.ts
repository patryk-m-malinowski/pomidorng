import { Meteor } from "meteor/meteor";
import { tasks } from "#pomidor/db/tasks/TaskCollection";

Meteor.publish("tasks.Task", function () {
  return tasks.find({});
});
