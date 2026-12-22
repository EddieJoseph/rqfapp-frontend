# Proposal

## Why

A participant created in the person settings is saved without their picture: the picture is uploaded, but the returned URL is missing from the following create call. The form reads the URL from component state before React has applied the update, which is delayed since the upgrade to React 19.

## What Changes

- The create call sends the URL returned by the picture upload, so the picture is linked to the new participant.
- A picture becomes mandatory when creating a participant. Without one, the form shows a message and sends nothing. Only the frontend enforces this.
- Only JPEG and PNG pictures are accepted, because the backend cannot read every image type.
- Cancelling the file selection leaves the form without a picture.

Out of scope:

- Participants already saved without a picture are not repaired.
- The other form fields are not validated.
- Error handling for failed backend calls stays as it is.

## Capabilities

### New Capabilities
- `participant-management`: how participants are created in the settings, including their picture.

### Modified Capabilities

## Impact

- `src/components/PersonSettingsAddPerson.jsx`
- No backend or API change and no new dependency.
