# backend-api-contract Specification

## Purpose

Fixes the HTTP contract between the frontend and the Qualitool backend, so that frontend changes such as library or tooling upgrades can be checked against it and never require a backend change.

## Requirements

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

### Requirement: Request bodies are unchanged
For every endpoint, the frontend SHALL send a JSON request body with the same field names, value types and structure as before this change. Field names SHALL stay as the backend defines them (for example `positiv`, `negativ`, `stared`), and no fields SHALL be added or removed.

#### Scenario: Saving a criterion
- **WHEN** a leader changes a criterion of a participant in the new build
- **THEN** the `PUT cb/{personId}/{checkboxId}/{version}` body is identical to the one the old build sends for the same change

#### Scenario: Adding an observation for a group
- **WHEN** a leader saves an observation and selects a group
- **THEN** the frontend sends one `POST comment/{version}` per group member, each with the fields `personId`, `blockId`, `checkboxId` and `text`

### Requirement: Authenticated requests carry the token
Every backend request SHALL send the leader's current Pocket ID access token (not the ID token) in the header `Authorization: Bearer <access_token>`.

#### Scenario: Loading the overview
- **WHEN** a logged-in leader opens the overview
- **THEN** the requests `GET person/`, `GET cb/` and `GET block/` carry the header `Authorization: Bearer <access_token>`

#### Scenario: Downloads and pictures
- **WHEN** a leader downloads the observations of a person as Excel or a participant picture is loaded
- **THEN** that request carries the same `Authorization: Bearer <access_token>` header

### Requirement: Versioned responses are read as before
For endpoints that return versioned data, the frontend SHALL read the payload from the `data` field and the version from the `versionNr` field, and SHALL send that version back in the `{version}` path segment of later update requests.

#### Scenario: Version is passed back
- **WHEN** the response to `GET comment/{personId}` has `versionNr` 42
- **THEN** the next update request is `GET comment/{personId}/42`

#### Scenario: Deleted observation in an update
- **WHEN** an update response contains an observation whose `blockId` and `authorName` are both null
- **THEN** the frontend removes that observation from the view

### Requirement: Person page polls for updates
While the person page is open, the frontend SHALL request `GET cb/{personId}/{version}` and `GET comment/{personId}/{version}` every 5 seconds, and SHALL stop when the page is left.

#### Scenario: Another leader adds an observation
- **WHEN** two leaders have the same person open and one adds an observation
- **THEN** the other leader sees it within about 5 seconds without reloading

#### Scenario: Leaving the person page
- **WHEN** a leader navigates from the person page to the overview
- **THEN** the polling requests stop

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
