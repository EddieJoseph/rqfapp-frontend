# client-routing Specification

## Purpose

Defines the client-side routes of the app under the `/app` base path and how navigation between them behaves, so that bookmarks, deep links and in-app navigation keep working across frontend changes.

## Requirements

### Requirement: Routes under the /app base path
The app SHALL serve its client-side routes under the base path `/app`. It SHALL provide these routes: `/` (overview), `/login`, `/logout`, `/person/{personId}`, `/post/{postId}`, `/settings`, `/usersettings`, `/personsettings` and `/groupsettings`. Each route SHALL show the same page as before this change.

#### Scenario: Deep link to a person
- **WHEN** a logged-in leader opens `https://rqfapp.ch/app/person/7` directly in the browser
- **THEN** the person page of person 7 is shown

#### Scenario: Bookmarked settings page
- **WHEN** a logged-in leader opens a bookmark of `https://rqfapp.ch/app/usersettings`
- **THEN** the user settings page is shown

### Requirement: Navigation bar is shown on every route
The app SHALL show the navigation bar with the links Übersicht, Login, Logout and Einstellungen on every route, and on small screens SHALL offer the same links in a side menu opened from the menu icon.

#### Scenario: Mobile side menu
- **WHEN** a leader taps the menu icon on a small screen
- **THEN** the side menu opens with the same links as the desktop navigation bar

#### Scenario: Active link
- **WHEN** a leader is on `/app/settings`
- **THEN** the Einstellungen link is marked as active in the same way as before this change

### Requirement: Navigation without a session
When there is no valid session token, the overview and the person page SHALL navigate to `/app/login`.

#### Scenario: Opening the overview without a token
- **WHEN** a leader without a `token` cookie opens `/app/`
- **THEN** the app navigates to `/app/login`

### Requirement: Navigation after login and logout
After a successful login the app SHALL navigate to the overview. Opening `/app/logout` SHALL end the session, show a logout message and then navigate to `/app/login`.

#### Scenario: Login
- **WHEN** a leader logs in successfully on `/app/login`
- **THEN** the app navigates to `/app/`

#### Scenario: Logout
- **WHEN** a leader opens `/app/logout`
- **THEN** the message "Erfolgreich Ausgeloggt." is shown and the app then navigates to `/app/login`

### Requirement: Switching between persons
When a leader moves from one person to another (from the overview or from the person page), the app SHALL change the URL to `/app/person/{personId}` and SHALL show the data of the new person only, without data of the previous person.

#### Scenario: From the overview
- **WHEN** a leader clicks a participant tile on the overview
- **THEN** the URL becomes `/app/person/{personId}` and that person's page is shown

#### Scenario: From one person to the next
- **WHEN** a leader on the page of person 3 switches to person 4
- **THEN** the URL becomes `/app/person/4` and only the criteria and observations of person 4 are shown

#### Scenario: Browser back button
- **WHEN** a leader switches from person 3 to person 4 and then presses the browser's back button
- **THEN** the URL is `/app/person/3` again and the data of person 3 is shown
