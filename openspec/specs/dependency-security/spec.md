# dependency-security Specification

## Purpose

Sets the rules for the frontend's npm dependencies, so that known vulnerabilities are found and either fixed or knowingly accepted, and the dependency tree contains only what the app uses.

## Requirements

### Requirement: No high or critical audit findings
`npm audit` on the committed `package-lock.json` SHALL report no findings of severity high or critical.

#### Scenario: Audit after the change
- **WHEN** `npm audit` is run on a fresh checkout
- **THEN** it reports 0 high and 0 critical findings

### Requirement: Remaining findings are documented
Every finding of severity low or moderate that `npm audit` reports SHALL be listed in the repository documentation with the affected package, the advisory id and the reason it is accepted or can't be fixed yet.

#### Scenario: Accepted moderate finding
- **WHEN** `npm audit` reports a moderate finding for a package
- **THEN** the documentation names that package and advisory and explains why the app is not affected or why there is no fix yet

#### Scenario: No undocumented findings
- **WHEN** the documented findings are compared with the output of `npm audit`
- **THEN** every reported finding is in the documentation

### Requirement: Only used packages are declared
`package.json` SHALL declare only packages that the app's source code, build, lint or test setup actually uses.

#### Scenario: Package without an import
- **WHEN** a package is declared in `package.json` but nothing in the source code, build, lint or test configuration imports or invokes it
- **THEN** it is removed from `package.json` and `package-lock.json`

### Requirement: Build-only packages are separated from runtime packages
Packages that are only needed to build, lint or test the app SHALL be declared as `devDependencies`. Packages that end up in the served bundle SHALL be declared as `dependencies`.

#### Scenario: Audit of the served code
- **WHEN** `npm audit --omit=dev` is run
- **THEN** it only covers packages that are part of the served bundle

### Requirement: Supported runtime and tooling versions
The app SHALL be built with a Node.js release that is in active or maintenance LTS, and its framework, build and UI libraries SHALL be on release lines that their maintainers still support.

#### Scenario: Abandoned library
- **WHEN** a library the app uses has had no release in years and has open, unfixed security advisories
- **THEN** it is replaced with a maintained alternative, or the reason for keeping it is documented as an accepted finding
