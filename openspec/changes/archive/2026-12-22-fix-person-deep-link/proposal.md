# Proposal

## Why

Opening `/app/person/{personId}` directly shows only the navigation bar, although the `client-routing` spec requires the person page. The person page requests people, criteria structure and blocks only when the token changes after it opened, which no longer happens since `RequireAuth` sets the token before showing the page.

## What Changes

- When the person page is shown, it loads whatever it needs and does not have yet: people with their images, the criteria structure and the blocks. Data that is already loaded is not requested again. This applies to opening the page and to switching to another person.
- A token change (for example a silent renewal) no longer reloads people, structure and blocks that are already loaded.
- Instead of an empty page, the person page shows a loading animation while the person is being loaded, and a message when the person does not exist or could not be loaded.
- Checkboxes and observations are loaded as before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `client-routing`: adds what the person page shows while its person is not available (loading, unknown person, failed request).

## Impact

- `src/components/Person.jsx`, `src/actions/person.js` (the caller has to know when loading the people has finished).
- No backend, API or dependency changes.
- Accepted limitation: people, groups or criteria changed elsewhere show up on the person page only after the overview or the browser is reloaded.
