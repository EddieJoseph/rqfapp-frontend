# participant-management Specification

## Purpose

Lets leaders create the participants of a training course, each with a picture to recognise them by.

## Requirements

### Requirement: The picture is linked to the new participant
When a participant is created, the frontend SHALL upload the chosen picture and SHALL send the URL returned by the upload as the picture URL of that participant.

#### Scenario: Participant created with a picture
- **WHEN** a leader chooses a JPEG or PNG picture and saves a new participant
- **THEN** the participant is created with the URL returned for that picture

#### Scenario: Picture upload fails
- **WHEN** the picture upload fails
- **THEN** no participant is created

### Requirement: A picture is mandatory
The frontend SHALL NOT create a participant without a picture. On an attempt to save without one, it SHALL show a message asking for a picture and SHALL send no request to the backend. The entered values SHALL be kept.

#### Scenario: Saving without a picture
- **WHEN** a leader saves a new participant without choosing a picture
- **THEN** a message asks for a picture, no request is sent and the entered values remain

#### Scenario: File selection removed again
- **WHEN** a leader chooses a picture, then removes the selection and saves
- **THEN** the form behaves as if no picture was ever chosen

#### Scenario: Picture added after the message
- **WHEN** the message is shown and the leader chooses a picture and saves
- **THEN** the participant is created

### Requirement: Only JPEG and PNG pictures are accepted
The frontend SHALL accept only JPEG and PNG files as the picture of a new participant. A file of any other type SHALL count as no picture.

#### Scenario: Unsupported file type
- **WHEN** a leader chooses a file of another type, such as WebP or HEIC, and saves
- **THEN** a message asks for a JPEG or PNG picture and no request is sent
