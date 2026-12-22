# Tasks

## 1. Load missing data

- [x] 1.1 In `src/components/Person.jsx`, request people (`getPeople`), criteria structure (`getStructure`) and blocks (`getBlocks`) only if the person, the structure or the blocks are missing from the store, both on mount and when the person id changes. Verify in the browser that opening `/app/person/8` directly shows name, image, groups, criteria and observations.
- [x] 1.2 Use the same check in the token and backend URL branch of `componentDidUpdate`, keeping the reload of checkboxes and observations. Verify that opening a person from the overview sends no new `person/`, `cb/` or blocks request.
- [x] 1.3 Verify that switching to a group member and using the browser's back button shows the data of the right person only.

## 2. Loading and error states

- [x] 2.1 Let `getPeople` in `src/actions/person.js` return its request so the caller can tell when it succeeded or failed, without changing what the existing callers do. Verify that the overview still loads.
- [x] 2.2 In `src/components/Person.jsx`, replace the empty page with `LoadingAnimation`, "Person nicht gefunden." or "Person konnte nicht geladen werden.". Verify with a slowed network, with `/app/person/999999`, and with the `person/` request blocked in the browser's developer tools.

## 3. Integration

- [x] 3.1 Run `npm test`, `npx --no-install eslint src` and `npm run build` and verify that all succeed.
