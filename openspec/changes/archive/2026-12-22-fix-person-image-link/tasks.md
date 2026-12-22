# Tasks

No component tests are planned: the project has no DOM test environment, and adding one needs new dependencies. Behaviour is checked in the running app against the local backend, with made-up participant data.

## 1. Picture link

- [x] 1.1 In `src/components/PersonSettingsAddPerson.jsx`, send the URL returned by `person/saveimg/` directly in the create call and remove the `imageUrl` state field. Verify that the `person/` request contains a non-empty `imageUrl` and that the picture of the new participant is displayed in the app

## 2. Mandatory picture

- [x] 2.1 On save without a picture, show a message asking for a JPEG or PNG picture and send no request. Verify in the browser's network tab that nothing is sent, the entered values remain, and saving works after choosing a picture
- [x] 2.2 Limit the file field and the check to JPEG and PNG, and clear the stored picture when the selection is removed or has another type. Verify with a WebP file and with a selection that is removed again: both show the message, without errors in the console

## 3. Integration check

- [x] 3.1 Create one participant with a JPEG and one with a PNG and verify both pictures are displayed. Run `npx --no-install eslint src` and `npm run build` and verify both succeed
