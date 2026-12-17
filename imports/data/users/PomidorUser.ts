import { pomidorUsers } from "#pomidor/db/users/PomidorUsers";
import MsoObject from "#pomidor/common/mso/MsoObject";

@MsoObject.Class({
  collectionName: "users",
  namespace: "pomidor.users",
  clientRegisterable: false,
})
//Note: For now, you cannot re-use the object after it's been registered on the server.
export class PomidorUser extends MsoObject {
  @MsoObject.Property({ client: "readonly" })
  declare createdAt: Date;
  /**
   * This property is special, so we don't want it to be sent to the server
   */
  @MsoObject.Property({ client: "readonly" })
  declare username: string;
  @MsoObject.Property({ init: false })
  declare isAdmin: boolean;
  @MsoObject.Property({ client: "readonly", init: null })
  declare lastLogin: Date | null;
  //Hash of the IP address of the user at the time of registration to prevent abuse of the system. GDPR-sensitive.
  @MsoObject.Property({ client: "hidden" }) //This is hidden by the publication, but we will mark it like this for documentation purposes
  declare registrationIp: string;
  /**
   * Users which were created manually in the users editor as opposed to registration.
   * Non admin users can only delete playground users
   */
  @MsoObject.Property({ init: false })
  declare playgroundUser: boolean;
}
