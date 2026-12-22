# Spec Delta

## ADDED Requirements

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
