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
The app SHALL show the navigation bar on every route. When a leader is logged in, it SHALL show the greeting "Willkommen <username>!" and the links Übersicht, Einstellungen and Logout. When no leader is logged in, it SHALL show only the link Login. On small screens it SHALL offer the same links in a side menu opened from the menu icon.

#### Scenario: Mobile side menu
- **WHEN** a leader taps the menu icon on a small screen
- **THEN** the side menu opens with the same links as the desktop navigation bar

#### Scenario: Active link
- **WHEN** a leader is on `/app/settings`
- **THEN** the Einstellungen link is marked as active in the same way as before this change

#### Scenario: Logged in
- **WHEN** a logged-in leader views any page
- **THEN** the navigation bar shows the greeting, Übersicht, Einstellungen and Logout, and no Login link

#### Scenario: Logged out
- **WHEN** the logout page is shown after logging out
- **THEN** the navigation bar shows only the Login link

### Requirement: Navigation without a session
Every route except `/login` and `/logout` SHALL require a session. When such a route is opened without a valid session and the session can't be renewed in the background, the app SHALL send the browser directly to the Pocket ID login, without showing the page first, and SHALL return to the opened route after a successful login.

#### Scenario: Opening the overview without a token
- **WHEN** a leader without a session (no tokens in local storage) opens `/app/`
- **THEN** the browser is sent to the Pocket ID login, and after the login the overview is shown

#### Scenario: Deep link without a session
- **WHEN** a leader without a session opens `/app/person/7`
- **THEN** the browser is sent to the Pocket ID login, and after the login the page of person 7 is shown

#### Scenario: Settings pages without a session
- **WHEN** a leader without a session opens `/app/settings`, `/app/usersettings`, `/app/personsettings`, `/app/groupsettings` or `/app/post/{postId}`
- **THEN** the browser is sent to the Pocket ID login and no backend request of that page is sent before the login

#### Scenario: Expired access token with a valid refresh token
- **WHEN** a leader opens a protected route while the access token has expired but can be renewed
- **THEN** the token is renewed in the background and the page is shown without a redirect to Pocket ID

### Requirement: Navigation after login and logout
After a successful login the app SHALL navigate to the route the leader opened before the login, or to the overview when the login was started from `/app/login` directly. Opening `/app/logout` SHALL end the session, and after the return from Pocket ID SHALL show the message "Erfolgreich Ausgeloggt." with a button to log in again, without navigating on its own.

#### Scenario: Login
- **WHEN** a leader starts the login on `/app/login` and logs in successfully at Pocket ID
- **THEN** the app navigates to `/app/`

#### Scenario: Logout
- **WHEN** a leader opens `/app/logout`
- **THEN** the session is ended at Pocket ID, the message "Erfolgreich Ausgeloggt." is shown with a button to log in again, and the app stays on `/app/logout`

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

### Requirement: Person page is never empty
While the person of `/person/{personId}` is not available, the person page SHALL show a loading animation, or a message when the person can't be shown. It SHALL NOT show an empty page.

#### Scenario: Person still loading
- **WHEN** a logged-in leader opens `/app/person/7` directly and the participants have not arrived yet
- **THEN** a loading animation is shown, and it is replaced by the page of person 7 once they arrive

#### Scenario: Unknown person
- **WHEN** a logged-in leader opens `/app/person/{personId}` with an id that no participant has
- **THEN** the message "Person nicht gefunden." is shown

#### Scenario: Loading fails
- **WHEN** the participants can't be loaded from the backend
- **THEN** the message "Person konnte nicht geladen werden." is shown
