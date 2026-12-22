# leader-authentication Specification

## Purpose

Defines how a leader logs in and out of the app with Pocket ID, which Pocket ID client the app uses in development and production, and how the session is kept and renewed in the browser.

## Requirements

### Requirement: Login with Pocket ID
The app SHALL log leaders in with the OpenID Connect authorization code flow with PKCE (`S256`) at the issuer `https://login.eddjos.ch`, as a public client without a client secret, with the scopes `openid email profile`. The app SHALL NOT show its own username or password form.

#### Scenario: Starting the login
- **WHEN** a leader without a session opens `/app/login`
- **THEN** the browser is sent to the Pocket ID authorization endpoint with `response_type=code`, a `code_challenge` with `code_challenge_method=S256` and the scopes `openid email profile`

#### Scenario: Returning from Pocket ID
- **WHEN** Pocket ID redirects back to `/app/login` with an authorization code
- **THEN** the app exchanges the code for tokens, loads `GET user/` and the leader is logged in

### Requirement: Pocket ID client per build
The dev server SHALL use the Pocket ID client `rqfapp-dev` (client id `64cd28f0-9231-47bc-a0a8-ded672d8fd31`). The production build SHALL use the client `rqfapp` (client id `2b527037-8d1f-4169-9fbc-6c37f2bff666`). The redirect URI SHALL be `<origin>/app/login` and the post-logout redirect URI `<origin>/app/logout`, where `<origin>` is the origin the app is served from.

#### Scenario: Local development
- **WHEN** a developer runs the dev server and logs in on `http://localhost:3000/app/`
- **THEN** the authorization request carries `client_id=64cd28f0-9231-47bc-a0a8-ded672d8fd31` and `redirect_uri=http://localhost:3000/app/login`

#### Scenario: Production
- **WHEN** a leader logs in on `https://rqfapp.ch/app/`
- **THEN** the authorization request carries `client_id=2b527037-8d1f-4169-9fbc-6c37f2bff666` and `redirect_uri=https://rqfapp.ch/app/login`

### Requirement: Session survives new tabs and restarts
The app SHALL keep the leader's tokens in the browser's local storage, so that the session is shared by all tabs of the app and survives a browser restart for as long as the tokens can be renewed.

#### Scenario: Opening a second tab
- **WHEN** a logged-in leader opens `/app/person/7` in a new tab
- **THEN** the person page is shown without a redirect to Pocket ID

#### Scenario: Browser restart
- **WHEN** a leader closes the browser and opens the app again the next day while the refresh token is still valid
- **THEN** the leader is still logged in

### Requirement: Access token is renewed in the background
The app SHALL renew the access token with the refresh token before it expires, without a page reload and without user interaction. Requests sent after the renewal SHALL carry the new access token.

#### Scenario: Token expires while the person page is open
- **WHEN** a leader keeps the person page open for longer than the access token lifetime
- **THEN** the token is renewed in the background, polling continues without errors and no redirect to Pocket ID happens

#### Scenario: Renewal is no longer possible
- **WHEN** the refresh token has expired or was revoked (for example because the leader was removed from the allowed groups)
- **THEN** the next protected route or the next request that gets 401 starts the Pocket ID login

### Requirement: Failed login does not loop
When Pocket ID returns an error to `/app/login` (for example `access_denied` for a user outside the allowed groups), the code exchange fails, or the backend answers 401 to a token from a login that just completed, the app SHALL show an error message with a button to try again, and SHALL NOT start a new login on its own.

#### Scenario: User outside the allowed groups
- **WHEN** Pocket ID redirects back to `/app/login` with `error=access_denied`
- **THEN** the app shows an error message and a button to log in again, and stays on `/app/login`

#### Scenario: Backend rejects a fresh token
- **WHEN** a login has just completed and the backend answers the first request with 401 (for example because it expects another client id)
- **THEN** the app shows an error message with a button to log in again, instead of sending the browser to Pocket ID again

### Requirement: Logout ends the Pocket ID session
Opening `/app/logout` SHALL remove the leader's tokens from the browser and send the browser to the Pocket ID end session endpoint. When Pocket ID redirects back to `/app/logout`, the app SHALL show the message "Erfolgreich Ausgeloggt." and a button to log in again, and SHALL NOT start a new login on its own.

#### Scenario: Leader logs out
- **WHEN** a logged-in leader clicks Logout
- **THEN** the tokens are removed from local storage, the Pocket ID session is ended, and `/app/logout` shows "Erfolgreich Ausgeloggt." with a button to log in again

#### Scenario: Logout in one tab
- **WHEN** a leader logs out in one tab and then uses the app in another tab
- **THEN** the other tab no longer has a session and its next protected route starts the Pocket ID login

### Requirement: Old session cookie is removed
The app SHALL delete the `token` cookie with path `/` left by earlier versions when it starts, and SHALL NOT read it.

#### Scenario: Leader of the old version opens the new version
- **WHEN** a browser with a `token` cookie from the old version opens the app
- **THEN** the cookie is deleted and the leader is sent to the Pocket ID login
