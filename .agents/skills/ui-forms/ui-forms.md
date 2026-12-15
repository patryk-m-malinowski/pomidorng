---
name: ui-forms
description: Convention on how to write UI forms (with labels and fields)
---

- Use this skill when writing UI forms with fields and labels (like EditTaskDlg.ts).

- For submittable forms (i.e. when we input new data or where there is a submit button):
  - Use <form ngNativeValidate class="com-patrykmalinowski-pomidor-form">
  - Use dialog buttons like in example.
- For non-submittable forms (like when we edit existing data and edits are saved in real-time):
  - Use <div class="com-patrykmalinowski-pomidor-form">. Don't use <form>.
- For labels and fields, do:
  <label>
  Label text:
  <element/>
  </label>

Example:
<input
hidden
readonly
autocomplete="username"
name="username"
[value]="username"
/>

Submittable form example:

<form
  ngNativeValidate
  class="com-patrykmalinowski-pomidor-form"
  (ngSubmit)="onSubmit()"
>
  <input
    hidden
    readonly
    autocomplete="username"
    name="username"
    [value]="username"
  />
  <label>
    Current Password:
    <pom-password-editor
      name="currentPassword"
      autocomplete="current-password"
      [(ngModel)]="currentPassword"
    />
  </label>
  <label>
    New Password:
    <pom-password-editor
      name="newPassword"
      autocomplete="new-password"
      [(ngModel)]="password"
    />
  </label>
  <label>
    Confirm Password:
    <pom-password-editor
      name="confirmPassword"
      autocomplete="new-password"
      [(ngModel)]="confirmPassword"
    />
  </label>
  <pom-stack-layout [selection]="errorMessage()">
    <pom-stack-page id="passwords-do-not-match">
      <p class="com-patrykmalinowski-avocado-error-message">
        Passwords do not match.
      </p>
    </pom-stack-page>
  </pom-stack-layout>
  <pom-dialog-buttons
    [show]="['ok', 'cancel']"
    (press)="onDlgButton($event)"
  ></pom-dialog-buttons>
</form>

Non-submittable form example:

<div class="com-patrykmalinowski-pomidor-form">
  <label>
    Title:
    <input
      type="text"
      name="title"
      [maxLength]="TASKS_CONSTANTS.MAX_TITLE_LENGTH"
      required
      [(ngModel)]="currentTask.title"
    />
  </label>

  <label>
    Extended Description (optional):
    <textarea
      class="min-h-50"
      name="description"
      [maxLength]="TASKS_CONSTANTS.MAX_DESCRIPTION_LENGTH"
      [(ngModel)]="currentTask.description"
    ></textarea>
  </label>

@if (error()) {

<p class="com-patrykmalinowski-avocado-error-message">
{{ error() }}
</p>
}

</div>
