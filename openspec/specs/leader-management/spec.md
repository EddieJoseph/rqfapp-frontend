# leader-management Specification

## Purpose

Defines the user settings page as a read-only overview of the leaders known to the backend, since leaders are created and removed in Pocket ID and no longer in the app.

## Requirements

### Requirement: Read-only list of known leaders
The user settings page (`/app/usersettings`) SHALL list every leader returned by `GET user/getall` with username, first and last name and email. It SHALL NOT offer controls to create, edit or delete leaders.

#### Scenario: Opening the user settings
- **WHEN** a logged-in leader opens `/app/usersettings`
- **THEN** each leader from `GET user/getall` is shown with username, name and email, and there is no create or delete icon

#### Scenario: Leader without email
- **WHEN** a leader in the response has no `email`
- **THEN** the entry is shown with username and name and without an error

### Requirement: Pointer to Pocket ID for managing leaders
The user settings page SHALL show the note "Leitpersonen werden über login.eddjos.ch verwaltet. Eine neue Leitperson erscheint hier nach ihrer ersten Anmeldung." above the list, where `login.eddjos.ch` is a link to `https://login.eddjos.ch`.

#### Scenario: Note is shown
- **WHEN** a logged-in leader opens `/app/usersettings`
- **THEN** the note is shown above the list and `login.eddjos.ch` links to `https://login.eddjos.ch`
