# JumpJob mobile: Step 0 notes

Study done on 13 Dec 2026, before the app was built. Repositories were cloned outside this project and only read. None is installed as a dependency, apart from Expo's own packages, and no code was copied.

## Sources

| Source | Licence | State | Idea taken | Not taken |
|---|---|---|---|---|
| [expo-haptics](https://docs.expo.dev/versions/latest/sdk/haptics/) | MIT | 58.0.8, works in Expo Go | **Use it** | |
| [mhpdev-com/react-native-haptics](https://github.com/mhpdev-com/react-native-haptics) | MIT | active, 1.1.1; needs a prebuild, not in Expo Go | nothing | native setup for speed we will not notice |
| [munimtechnologies/munim-haptics](https://github.com/munimtechnologies/munim-haptics) | Apache-2.0 | young, 0.3.0; needs Nitro and a dev build | nothing | custom patterns, which this app has no use for |
| [callstack/react-native-ios-kit](https://github.com/callstack/react-native-ios-kit) | MIT | last commit June 2021 | how grouped rows are composed | as a dependency |
| [henrymoulton/human](https://github.com/henrymoulton/human) | MIT | last commit Feb 2021, 0.1.0 | naming tokens after text styles | as a dependency |
| [POLPROG-TECH/Native-UI](https://github.com/POLPROG-TECH/Native-UI) | MIT | active | token layout: colour, type, 4 pt spacing, motion, haptics | as a dependency |
| [dickwu/apple-design-skill](https://github.com/dickwu/apple-design-skill) | MIT for its own text; **the Apple guideline text inside is not** | active | review checklist, haptics guidance | copying any text |
| [reyjoypsabino/mobile-app-ux-design-skill](https://github.com/reyjoypsabino/mobile-app-ux-design-skill) | **none** | the repo holds only a README, not the files it describes | 44 pt / 48 dp touch targets (standard) | everything else |
| [expo/skills](https://github.com/expo/skills) | MIT | active | native UI guidance: use system controls, which bring their own haptics | |
| [hamen/material-3-skill](https://github.com/hamen/material-3-skill) | MIT | July 2026 | Material type scale, colour roles | dynamic colour, Expressive styling |
| [zacwest gist](https://gist.github.com/zacwest/916d31da5d03405809c4) | none stated | | confirms the iOS sizes in your prompt | |
| [Alansdead gist](https://gist.github.com/Alansdead/b2796532feb7e76e4eb6833927500388) | CodePen licence | a web page about type | test at all 12 Dynamic Type sizes; body reaches about 310% | copying its code |

Corrections to the links as described: two of the three "iOS pattern" libraries are unmaintained, and one "design rules" repository is effectively empty.

## Haptics: `expo-haptics`

One [haptics.ts](../src/haptics.ts) with named events, off when the user turns it off. It uses Android's own feedback effects, so the phone's touch feedback setting also silences it.

| Event | When | Feel |
|---|---|---|
| `generated` | crafting finishes | success |
| `uploaded` | a resume PDF finishes importing | success |
| `stageChanged` | a job moves to another stage | medium impact |
| `tabChanged` | tab or segment switch | selection |
| `refresh` | pull to refresh passes its trigger | light impact |
| `blocked` | 402 or 429 | warning |
| `destructive` | delete or sign-out confirmation appears | warning |
| `failed` | crafting or an upload fails | error |

No haptic on ordinary taps. Switches and pickers keep the system's own.

## Sharing into the app

Our own config plugin, [with-share-text.js](../plugins/with-share-text.js), instead of a library. It adds Android's "share text" entry and turns the text into `jumpjob://share?text=...`. It needs a development build.

**Limit:** many job apps share only a link. The backend needs the job text (at least 80 characters) and does not fetch links, so a shared link fills "Job link" and you paste the description.

## Decisions

| Topic | Decision |
|---|---|
| Platforms | Android only |
| Colour | emerald pine, ochre gold, warm alabaster and obsidian, as the dashboard |
| Tabs | Craft, Tracker, Resumes, Account |
| Packages | npm |
| API client | imported from `client/src/components/common/shared/` |
| Google and GitHub sign-in | the dashboard page `/auth/mobile` hands the code back to the app |
| Default resume | remembered on the phone; the backend has no such field |
| Mock server (MSW) | tests only; the app talks to the real backend |
| Settings | two `EXPO_PUBLIC_` variables, listed in the [README](../README.md) |

## API facts the app relies on

Success replies are the body itself; errors are `{ "error": { "code", "message", "fields" } }`, with `x-request-id` and `retry-after` headers. A free account keeps 3 resumes, a paid one 20. Crafting is limited to 5 a minute and 20 a day. Results are saved through a queue, so a new one can be missing for a moment.
