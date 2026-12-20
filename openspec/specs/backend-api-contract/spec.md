# backend-api-contract Specification

## Purpose

Fixes the HTTP contract between the frontend and the Qualitool backend, so that frontend changes such as library or tooling upgrades can be checked against it and never require a backend change.

## Requirements

### Requirement: Backend base URL
The frontend SHALL send all backend requests to the base URL `https://rqfapp.ch/api/` in the production build. Each request URL SHALL be the base URL followed directly by the endpoint path, without normalizing slashes.

#### Scenario: Production build
- **WHEN** the production build of the app sends any backend request
- **THEN** the request URL starts with `https://rqfapp.ch/api/`

### Requirement: Endpoint inventory is unchanged
The frontend SHALL use only the endpoints, methods and path layouts listed in the scenario "Endpoint list". It SHALL NOT add, remove or rename endpoints, and SHALL NOT change the path layout.

#### Scenario: Endpoint list
- **WHEN** the requests of all flows of the app are collected
- **THEN** each one matches one of these methods and paths (after the base URL; segments in braces are filled in from app state):

| Method | Path (after the base URL) |
| --- | --- |
| POST | `authenticate` |
| GET | `user/` |
| GET | `user/getall` and `user/getall/` |
| DELETE | `user/delete/{userId}` |
| POST | `register/` |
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
- **WHEN** a leader performs the same action (log in, open the overview, open a person, set a criterion, add, star or delete an observation, manage users, persons or groups) in the old and the new build
- **THEN** both builds send the same sequence of requests with the same methods and URLs

### Requirement: Request bodies are unchanged
For every endpoint, the frontend SHALL send a JSON request body with the same field names, value types and structure as before this change. Field names SHALL stay as the backend defines them (for example `positiv`, `negativ`, `stared`), and no fields SHALL be added or removed.

#### Scenario: Saving a criterion
- **WHEN** a leader changes a criterion of a participant in the new build
- **THEN** the `PUT cb/{personId}/{checkboxId}/{version}` body is identical to the one the old build sends for the same change

#### Scenario: Adding an observation for a group
- **WHEN** a leader saves an observation and selects a group
- **THEN** the frontend sends one `POST comment/{version}` per group member, each with the fields `personId`, `blockId`, `checkboxId` and `text`

### Requirement: Login and session token
The frontend SHALL log in with `POST authenticate` and a JSON body with `username` and `password`, and SHALL take the session token from the `token` field of the response. It SHALL keep the token in the cookie `token` with path `/`, so that leaders who are logged in stay logged in when the new version is deployed.

#### Scenario: Successful login
- **WHEN** a leader logs in with valid credentials
- **THEN** the cookie `token` holds the token from the response and the overview opens

#### Scenario: Session survives the deployment
- **WHEN** a leader logged in with the old version opens the app after the new version has been deployed
- **THEN** the app reads the existing `token` cookie and the leader is still logged in

### Requirement: Authenticated requests carry the token
Every request except `POST authenticate` SHALL send the session token unchanged as the value of the `Authorization` header, without a prefix such as `Bearer`.

#### Scenario: Loading the overview
- **WHEN** a logged-in leader opens the overview
- **THEN** the requests `GET person/`, `GET cb/` and `GET block/` carry the header `Authorization: <token>`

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
The frontend SHALL log the leader out and navigate to `/app/logout` when a backend request returns status 401, or when more than 10 polling requests on the person page have failed within a window of 10 polling cycles (the failure count is reset every 10 cycles).

#### Scenario: Expired session
- **WHEN** a backend request returns 401
- **THEN** the session is cleared and the browser navigates to `/app/logout`

#### Scenario: Backend unreachable while polling
- **WHEN** the backend is unreachable and more than 10 polling requests fail on the person page within 10 polling cycles
- **THEN** the browser navigates to `/app/logout`
