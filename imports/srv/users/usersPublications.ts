import { Meteor } from "meteor/meteor";
import { pomidorUsers } from "#pomidor/common/users/pomidorUsers";

Meteor.publish("pomidor.users.PomidorUser", function () {
  //Unfortunately, when a user is registered, partial data is inserted into the database,
  //so we don't want partial data to be sent to the client,
  //hence we check the isAdmin flag
  return pomidorUsers.find(
    { isAdmin: { $exists: true } },
    { fields: { services: 0, registrationIp: 0 } },
  );
});
