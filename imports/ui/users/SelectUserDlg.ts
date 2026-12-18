import { Component, OnDestroy, OnInit, ViewChild, signal } from "@angular/core";
import { Tracker } from "meteor/tracker";
import { pomidorUsers } from "#pomidor/common/users/pomidorUsers";
import { PomidorUser } from "#pomidor/common/users/PomidorUser";
import type { ServerPojo } from "#pomidor/mso/ObjectsPool";
import { PoolFactory } from "#pomidor/mso/PoolFactory";
import { UserField } from "#pomidor/ui/tasks/UserField";
import { DialogButtons } from "#pomidor/ui/util/dialog/DialogButtons";
import { SubmittableDlg } from "#pomidor/ui/util/dialog/SubmittableDlg";

/**
 * A dialog which allows the user to select a user from the system.
 */
@Component({
  selector: "pomidor-select-user-dlg",
  standalone: true,
  imports: [SubmittableDlg, DialogButtons, UserField],
  template: `
    <pomidor-submittable-dlg title="Select User">
      <div class="flex flex-col gap-2.5">
        <div
          class="pomidor-users-list overflow-y-scroll flex flex-col max-h-75"
        >
          @for (user of users(); track user._id) {
            <div
              class="pomidor-users-list__item flex cursor-pointer flex-col gap-1 p-1"
              (mousedown)="dialog.submit(user._id)"
            >
              <pomidor-user-field [userId]="user._id!" [showIcon]="true" />
            </div>
          }
        </div>
        <pomidor-dialog-buttons
          [show]="['cancel']"
          (press)="dialog.submit(null)"
        />
      </div>
    </pomidor-submittable-dlg>
  `,
})
export class SelectUserDlg implements OnInit, OnDestroy {
  @ViewChild(SubmittableDlg, { static: true })
  protected dialog!: SubmittableDlg<string>;

  protected readonly users = signal<PomidorUser[]>([]);
  private tracker: Tracker.Computation | null = null;

  /**
   * Interface implementation
   */
  public ngOnInit(): void {
    this.tracker = Tracker.autorun(() => {
      const handle = Meteor.subscribe("pomidor.users.PomidorUser");
      const pojos = pomidorUsers.find({}).fetch() as unknown as ServerPojo[];
      this.users.set(
        pojos.map((pojo) =>
          PoolFactory.instance.getPool(PomidorUser).createOrUpdate(pojo),
        ),
      );
    });
  }

  public ngOnDestroy(): void {
    this.tracker?.stop();
  }

  /**
   * @returns The selected user ID, or null if cancelled.
   */
  public open(): Promise<string | null> {
    return this.dialog.open();
  }
}
