import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";

@Component({
  standalone: true,
  selector: "pomidor-introduction",
  imports: [RouterLink],
  host: { class: "block flex-1 min-h-0 overflow-y-auto" },
  template: `
    <div class="pomidor-introduction flex justify-center p-5">
      <div class="max-w-3xl">
        <h1>Introduction to Pomidor</h1>
        <h2>What is Pomidor?</h2>
        <!-- The two paragraphs below must be identical to the first two paragraphs in README.md #context -->
        <p>
          Pomidor ('tomato' in Polish) is a to-do list web app which I've
          originally created for a community farm in North Somerset (UK) to help
          them manage tasks (weeding, planting seeds, transplanting seeds, etc).
          The problem that it solved was that when members traveled to the farm
          to help out in the weekends, they sometimes realized they've had
          nothing to do, hence they've made a wasted journey. This app made it
          possible for them to view all tasks from anywhere with internet access
          on either a desktop or mobile device, so that they knew if there was
          anything to do before they traveled to the farm. It also provided a
          centralized place for all the information/notes related to the tasks,
          eliminating the need for paper notes.
        </p>
        <p>
          The community farm is unfortunately no longer open, but I've
          re-purposed Pomidor as a portfolio project to showcase my skills. This
          app originally only allowed members of the farm to register and not
          the general public, but it now I've redesigned it slightly so that
          anyone can register in order to make it as easy as possible for anyone
          to try it out! Registration does not require users to enter their
          email address or any other personal information. Alternatively, you
          can also log in as a guest, which allows you to view the data but not
          make any changes.
        </p>
        <p>
          In order to save server resources, accounts that have been inactive
          for over 7 days are automatically deleted along with the tasks they
          have created.
        </p>
        <!-- The paragraph below must be identical to the one in README.md #context -->
        <h2>Concurrency control</h2>
        <p>
          Pomidor uses no locking mechanism when it comes to multiple users
          editing the same piece of information in a field. If a user edits a
          data field, the change is sent immediately to the server, and then to
          other users of the app who can then see the change quickly. If two
          users update the same field at the same time, the latest update wins.
          There are no 'save' buttons, which makes user experience smoother, but
          it can cause data loss if someone accidentally deletes text in a
          field. This is not a major problem in this app though because the
          fields store relative small amounts of information, and the user can
          undo in most cases.
        </p>
        <h2>Tasks Manager</h2>
        <img
          class="{{ IMG_CLASS }}"
          src="/screenshots/tasks_edit.png"
          alt="Tasks manager"
        />
        <p>
          The Tasks Page contains three columns: "To Do", "In Progress", and
          "Done". When a task is created, it initially appears in the To Do
          column but can be moved left or right by clicking on the left/right
          arrows respectively.
        </p>
        <p>
          Like in small teams project management tools, anyone can edit other
          people's tasks, so please don't be surprised if you see other people
          changing or deleting your tasks!
        </p>
        <p>
          To save the server's resources, each user is restricted to creating a
          maximum of 5 tasks.
        </p>
        <h2>Users manager</h2>
        <img
          class="{{ IMG_CLASS }}"
          src="/screenshots/users.png"
          alt="Users manager"
        />
        <p>
          This app contains a simple user accounts manager. It contains a table
          of all the users registered on this system, plus a few limited
          options.
        </p>
        <p>
          Anyone can create <b>playground</b> users in the users manager, which
          are temporary accounts for testing purposes. They can be logged-into
          just like normally-registered users, but also anyone can delete them
          or change their password at any time.
        </p>
        <p>
          Please note that only playground users can be edited by other users.
          Regular users (registered via the registration form) are protected and
          can only be edited by themselves.
        </p>
        <p>
          To save the server's resources, each user (IP address) is restricted
          to creating a maximum of 5 accounts, regular or playground users
          combined.
        </p>
        <h1 class="text-center">Enjoy!</h1>
        <a routerLink="/">← Back to Home</a>
      </div>
    </div>
  `,
})
export class Introduction {
  protected readonly IMG_CLASS = "max-w-lg w-full self-center";
}
