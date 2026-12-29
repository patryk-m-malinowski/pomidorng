# Pomidor

## Context

Pomidor ('tomato' in Polish) is a to-do list web app which I've originally created for a community farm in North Somerset (UK) to help them manage tasks (weeding, planting seeds, transplanting seeds, etc). The problem that it solved was that when members traveled to the farm to help out in the weekends, they sometimes realized they've had nothing to do, hence they've made a wasted journey. This app made it possible for members to view all tasks from anywhere with internet access on either a desktop or mobile device, so that they knew if there was anything to do before they traveled to the farm. It also provided a centralized place for all the information/notes related to the tasks, eliminating the need for paper notes and confusions over outdated information.

![Pomidor app tasks page](public/screenshots/tasks_edit.png)
![Pomidor app users page](public/screenshots/users.png)

The community farm is unfortunately no longer open, but I've re-purposed Pomidor as a portfolio project to showcase my skills. This app originally only allowed members of the farm to register and not the general public, but it now I've redesigned it slightly so that anyone can register in order to make it as easy as possible for people to try it out! Registration does not require users to enter their email address or any other personal information, and there aren't even password strength checks (minimum length, special characters, etc). This of course would be deemed bad security practice in a real-life commercial app, but is fine for this. Alternatively, you can also log in as a guest, which allows you to view the data but not make any changes.

In order to save server resources, accounts that have been inactive for over 7 days are automatically deleted along with the tasks they have created.

A live version Pomidor for anyone to try is hosted on https://pomidor.patrykmalinowski.com

## Concurrency control

Pomidor uses no locking mechanism when it comes to multiple users editing the same piece of information in a field. If a user edits a data field, the change is sent immediately to the server, and then to other users of the app who can then see the change quickly. If two users update the same field at the same time, the latest update wins. There are no 'save' buttons, which makes user experience smoother, but it can cause data loss if someone accidentally deletes text in a field. This is not a major problem in this app though because the fields store relative small amounts of information, and the user can undo in most cases.

## The Software Stack

Pomidor was originally written in [Svelte](https://svelte.dev/) when used by the farm. I then started to re-write it in React, but after discovering Angular, that became my personal favourite JavaScript framework. I have re-written the final version in Angular in order to learn the framework properly.

The frontend is written in [Angular](https://angular.dev) (v20 at time of writing), using [CDK](https://www.npmjs.com/package/@angular/cdk) overlay for popups/windows. Styling is done using [SASS](https://sass-lang.com/) for re-useable styles and [Tailwind CSS](https://tailwindcss.com/) for one-off, inline styles. The Block-Element-Modifier (BEM) convention is used for CSS class names.

The backend is [NodeJs](https://nodejs.org) with [MeteorJs](https://meteor.com) as the library which handles data persistence in a [MongoDB](https://www.mongodb.com/) database and synchronization of data across multiple clients. Using Meteor meant I didn't have to worry about implementing things such as a REST API for exchanging data, ORM and persistence, and algorithms for merging changes from multiple clients.

This project uses Meteor Server Objects (MSO) (folder `/imports/mso`), which is my own library inspired by the awesome [Qooxdoo Server Objects](https://github.com/johnspackman/qooxdoo-serverobjects). It allows you to represent Meteor Mongo documents as class objects of instead of POJOs, meaning that. Objects are mutable and unique per runtime, and property changes are automatically synced with the server and clients. I may release it as a separate open source project in the future.

## Installation

If you want to run Pomidor locally on your machine, please do the following:

1. Install Meteor (https://docs.meteor.com/about/install.html)
1. `git clone https://github.com/patryk-m-malinowski/pomidorng && cd pomidorng`
1. `meteor npm install`
1. `npm run dev`

## Testing

For unit tests, run `npm run test`. After the Node tests have completed you will be told to navigate to a page in your browser (normally localhost:3000) to run the browser unit tests.
For integration + E2E tests, run `npm run test-app`.
