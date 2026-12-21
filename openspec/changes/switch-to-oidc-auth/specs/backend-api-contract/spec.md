# Spec Delta

## MODIFIED Requirements

### Requirement: Backend base URL
The frontend SHALL send all backend requests to the base URL `https://rqfapp.ch/api/` in the production build and to `http://localhost:8082/` on the dev server. Each request URL SHALL be the base URL followed directly by the endpoint path, without normalizing slashes.

#### Scenario: Production build
- **WHEN** the production build of the app sends any backend request
- **THEN** the request URL starts with `https://rqfapp.ch/api/`

#### Scenario: Dev server
- **WHEN** the app runs on the dev server and sends any backend request
- **THEN** the request URL starts with `http://localhost:8082/`

### Requirement: Endpoint inventory is unchanged
The frontend SHALL use only the endpoints, methods and path layouts listed in the scenario "Endpoint list". It SHALL NOT add, remove or rename endpoints, and SHALL NOT change the path layout.

#### Scenario: Endpoint list
- **WHEN** the requests of all flows of the app are collected
- **THEN** each one matches one of these methods and paths (after the base URL; segments in braces are filled in from app state):

| Method | Path (after the base URL) |
| --- | --- |
| GET | `user/` |
| GET | `user/getall` and `user/getall/` |
| GET | `person/`, `person/{personId}` |
| POST | `person/`, `person/saveimg/` |
| DELETE | `person/{personId}` |
| GET | `group/` |
| POST | `group/` |
| DELETE | `group/{groupId}` |
| GET | `block/`, `block/{blockId}` |
| GET | `cb/`, `cb/{personId}`, `cb/{personId}/{version}` |
| PUT | `cb/{personId}/{checkboxId}/{version}` |
| GET | `comment/{personId}`, `comment/{personId}/{version}` |
| POST | `comment/{version}`, `comment/star/{commentId}/{value}/{version}` |
| DELETE | `comment/{commentId}` |

#### Scenario: Same requests for the same user action
- **WHEN** a leader performs the same action (open the overview, open a person, set a criterion, add, star or delete an observation, list users, manage persons or groups) in the old and the new build
- **THEN** both builds send the same sequence of requests with the same methods and URLs

#### Scenario: No removed endpoints are called
- **WHEN** a leader logs in, logs out or opens the user settings
- **THEN** the frontend sends no request to `authenticate`, `register/`, `logout` or `user/delete/{userId}`

### Requirement: Authenticated requests carry the token
Every backend request SHALL send the leader's current Pocket ID access token (not the ID token) in the header `Authorization: Bearer <access_token>`.

#### Scenario: Loading the overview
- **WHEN** a logged-in leader opens the overview
- **THEN** the requests `GET person/`, `GET cb/` and `GET block/` carry the header `Authorization: Bearer <access_token>`

#### Scenario: Downloads and pictures
- **WHEN** a leader downloads the observations of a person as Excel or a participant picture is loaded
- **THEN** that request carries the same `Authorization: Bearer <access_token>` header

### Requirement: Error handling of backend responses
When a backend request returns 401, the frontend SHALL renew the access token once and repeat the request; if that fails, it SHALL start the Pocket ID login for the current route. When a request returns 503, the frontend SHALL repeat it up to 3 times, at least 2 seconds apart. Failed polling requests SHALL NOT log the leader out.

#### Scenario: Expired access token
- **WHEN** a backend request returns 401 and the token can be renewed
- **THEN** the request is repeated once with the new access token and the leader stays on the page

#### Scenario: Expired session
- **WHEN** a backend request returns 401 and renewing the token fails
- **THEN** the browser is sent to the Pocket ID login and returns to the same route afterwards

#### Scenario: First request of a new leader
- **WHEN** the first request of a leader returns 503 because the backend couldn't load the profile from Pocket ID
- **THEN** the frontend repeats the request after at least 2 seconds, and the page loads once a retry succeeds

#### Scenario: Backend unreachable while polling
- **WHEN** the backend is unreachable and more than 10 polling requests fail on the person page within 10 polling cycles
- **THEN** a warning "Verbindung zum Server unterbrochen." is shown at most once per 10 polling cycles, polling continues, and the leader is not logged out

#### Scenario: Backend reachable again
- **WHEN** the backend becomes reachable again after a polling warning
- **THEN** the next polling cycle updates the criteria and observations without a reload

## REMOVED Requirements

### Requirement: Login and session token
**Reason**: The backend removed `POST authenticate` and its own session token. Leaders log in at Pocket ID, and the backend accepts only Pocket ID access tokens.
**Migration**: Login is defined in the `leader-authentication` capability. The `token` cookie is no longer read and is deleted on start, so leaders logged in with the old version log in once at Pocket ID after the deployment.
