# Spec Delta

## MODIFIED Requirements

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
