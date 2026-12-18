# Changelog

<!-- next version -->
## v0.5.0

### Breaking changes

- `drawer`: Closing a drawer now asks the drawers open over it to close first, the top one first, and a drawer can refuse with `cancel()`. ([#535](https://github.com/SigNoz/components/pull/535))
  Each drawer over it gets its own `onClose`. It can return a promise, such as a "Discard changes?" confirm, and the drawers under it wait.
  When the app closes a drawer, the drawers over it get `onClose('parent-close')` and close with it. They cannot refuse it.

  **What to do:** To keep a drawer open from `onClose`, call `cancel()`. A drawer that leaves `open` as true now agrees to close.
  Before: `onClose={() => (dirty ? setAskDiscard(true) : setOpen(false))}`
  After: `onClose={(reason, { cancel }) => { if (reason === 'parent-close' || !dirty) { setOpen(false); } else { cancel(); setAskDiscard(true); } }}`
  Add a case for `parent-close` to a `switch` that lists every `DrawerCloseReasonType`. For that reason, set `open` to `false` and do not ask about unsaved edits.

### Added

- `combobox`: A `Combobox` row with `removeDisabled` stays selected, and `removeDisabledTooltip` gives the reason. ([#536](https://github.com/SigNoz/components/pull/536))
  Its chip has no remove button and shows the reason on hover. The list, the clear button and `Delete` do not remove it.
  `disabled` now only stops a row from being added. A selected row with `disabled` can now be removed.
- `combobox`: `Combobox` takes `onRenderedItemsChange`, which gets the values of the `item` rows that the open list renders. ([#533](https://github.com/SigNoz/components/pull/533))
  Hints, the create row and custom values are left out. With `virtualized`, it gets the rows in view and a few on each side, once a scroll stops.
  It runs again when the search changes the rows. It reports no rows while the list is loading. When the list closes after a report, it runs once with `[]`.
- `drawer`: `Drawer` takes `pageInset`, the space that a fixed header or bottom strip of the app uses, so the panel does not cover it. `DrawerProvider` sets it once for every drawer. ([#548](https://github.com/SigNoz/components/pull/548))
  Wrap the app in it: `<DrawerProvider pageInset={{ bottom: 'var(--bottom-strip-height, 0px)' }}>`. The panel keeps its 16px gap beyond the strip.
  A `pageInset` on one drawer replaces the one of the provider. It is the same prop as on `Toaster`.
  The backdrop of a task drawer still covers the full window. A nested drawer uses the `pageInset` of the outer drawer. A drawer with a `container` does not use the provider.

### Fixed

- `drawer`: An inspector drawer opened over a task drawer no longer blocks the task drawer. ([#532](https://github.com/SigNoz/components/pull/532))
  You can click items in the task drawer while the inspector is open.
  The arrow keys, Home and End now reach the page, as they do with an inspector alone.


## [0.4.0](https://github.com/SigNoz/components/compare/v0.3.0...v0.4.0) (2026-11-19)


### ⚠ BREAKING CHANGES

* **form:** add Form, Field and the field shorthands for react-hook-form ([#512](https://github.com/SigNoz/components/issues/512))
* **input:** show the focus ring on keyboard focus only and size the field sm, md and lg ([#497](https://github.com/SigNoz/components/issues/497))
* **breadcrumb:** build the crumb popup on Popover, which gains Popover.Trigger ([#488](https://github.com/SigNoz/components/issues/488))
* **drawer:** rework drawer on base-ui ([#482](https://github.com/SigNoz/components/issues/482))
* **skeleton:** rework skeleton on semantic tokens ([#470](https://github.com/SigNoz/components/issues/470))
* **alert-dialog:** rework alert dialog on base-ui ([#468](https://github.com/SigNoz/components/issues/468))
* **dialog:** rework dialog on base-ui ([#466](https://github.com/SigNoz/components/issues/466))
* **kbd:** rework kbd with named keys, shortcuts and semantic tokens ([#478](https://github.com/SigNoz/components/issues/478))
* **typography:** rework the component ([#459](https://github.com/SigNoz/components/issues/459))
* **avatar:** rework avatar on semantic tokens with a required name, size and color ([#477](https://github.com/SigNoz/components/issues/477))
* **pin-list:** remove PinList ([#474](https://github.com/SigNoz/components/issues/474))
* **text-ellipsis:** remove TextEllipsis ([#473](https://github.com/SigNoz/components/issues/473))
* **date-picker:** remove DatePicker ([#472](https://github.com/SigNoz/components/issues/472))
* **table:** remove Table and DataTable ([#471](https://github.com/SigNoz/components/issues/471))
* **pagination:** rework pagination on the new spec ([#467](https://github.com/SigNoz/components/issues/467))
* **breadcrumb:** rework breadcrumb with per-item render ([#465](https://github.com/SigNoz/components/issues/465))
* **popover:** rework popover on base-ui ([#449](https://github.com/SigNoz/components/issues/449))

### Features

* **alert-dialog:** rework alert dialog on base-ui ([#468](https://github.com/SigNoz/components/issues/468)) ([639f975](https://github.com/SigNoz/components/commit/639f9753cd0a6d736fa0a3c2160ea9cd227f77f5))
* **avatar:** rework avatar on semantic tokens with a required name, size and color ([#477](https://github.com/SigNoz/components/issues/477)) ([af1ef2c](https://github.com/SigNoz/components/commit/af1ef2ce59fb531f0a60affa312af30598dfa878))
* **breadcrumb:** build the crumb popup on Popover, which gains Popover.Trigger ([#488](https://github.com/SigNoz/components/issues/488)) ([6e637c0](https://github.com/SigNoz/components/commit/6e637c0d85a0f04bc324d22f3c13d42511851137))
* **breadcrumb:** rework breadcrumb with per-item render ([#465](https://github.com/SigNoz/components/issues/465)) ([2293cc9](https://github.com/SigNoz/components/commit/2293cc992548213b7a766fcff5bf63f882e6a828))
* **button:** add noLoadingEffect to turn off the ghost loading glow ([#458](https://github.com/SigNoz/components/issues/458)) ([f024b3e](https://github.com/SigNoz/components/commit/f024b3ec460aafd7df386ae2a373fb67270c3ff4))
* **callout:** let Callout.Link and AlertStrip.Link run an inline action ([#502](https://github.com/SigNoz/components/issues/502)) ([fc4b0a1](https://github.com/SigNoz/components/commit/fc4b0a1c46a21c0314ddd053921d8ff0539e8e9c))
* **card:** add the Card component ([#503](https://github.com/SigNoz/components/issues/503)) ([be9c1a6](https://github.com/SigNoz/components/commit/be9c1a601f8fd511855bb1a4764e2f062846bdc9))
* **collapse:** add the Collapse component ([#504](https://github.com/SigNoz/components/issues/504)) ([1e364e5](https://github.com/SigNoz/components/commit/1e364e544013c68c6875276dcd7bfbc46e29570d))
* **color-picker:** add the ColorPicker component ([#508](https://github.com/SigNoz/components/issues/508)) ([8355373](https://github.com/SigNoz/components/commit/835537349fb20f3cc8dcc990be14aec217d5ab1c))
* **date-picker:** add the DatePicker component ([#507](https://github.com/SigNoz/components/issues/507)) ([d355cb6](https://github.com/SigNoz/components/commit/d355cb64214f73d4d4e9875b771a73e8f5f1dcaf))
* **date-picker:** remove DatePicker ([#472](https://github.com/SigNoz/components/issues/472)) ([0df7924](https://github.com/SigNoz/components/commit/0df7924d0340499bd190d5bb6980abda70ca8a3f))
* **dialog:** rework dialog on base-ui ([#466](https://github.com/SigNoz/components/issues/466)) ([62d349b](https://github.com/SigNoz/components/commit/62d349b6d78cda221ba12a7230c1dc8959d36332))
* **drawer:** rework drawer on base-ui ([#482](https://github.com/SigNoz/components/issues/482)) ([24fc618](https://github.com/SigNoz/components/commit/24fc6183cea767c956869ecc6d074a3d1d3243f6))
* **form:** add Form, Field and the field shorthands for react-hook-form ([#512](https://github.com/SigNoz/components/issues/512)) ([ff70fcc](https://github.com/SigNoz/components/commit/ff70fccb4ebb4459740d59f87e376b5d06781b1d))
* **input:** show the focus ring on keyboard focus only and size the field sm, md and lg ([#497](https://github.com/SigNoz/components/issues/497)) ([5895326](https://github.com/SigNoz/components/commit/58953264ebc0be355238e70f745c48f2787c1904))
* **kbd:** rework kbd with named keys, shortcuts and semantic tokens ([#478](https://github.com/SigNoz/components/issues/478)) ([4e8ec61](https://github.com/SigNoz/components/commit/4e8ec61c2c3a6d596959728e78aa2f23d8f00461))
* **pagination:** rework pagination on the new spec ([#467](https://github.com/SigNoz/components/issues/467)) ([8128645](https://github.com/SigNoz/components/commit/8128645c57c84b9868e8eede00c1dbb2b786fba9))
* **pin-list:** remove PinList ([#474](https://github.com/SigNoz/components/issues/474)) ([a1f347f](https://github.com/SigNoz/components/commit/a1f347f8c13741e19c17fa8d75a33e616e5c3a9c))
* **popover:** rework popover on base-ui ([#449](https://github.com/SigNoz/components/issues/449)) ([57dc971](https://github.com/SigNoz/components/commit/57dc9717c08361c2787108a12f198c9991eeebb0))
* **skeleton:** rework skeleton on semantic tokens ([#470](https://github.com/SigNoz/components/issues/470)) ([0abe49f](https://github.com/SigNoz/components/commit/0abe49f0db3a52c4653aaae619c5ddf7ff2275cd))
* **steps:** add the Steps component ([#509](https://github.com/SigNoz/components/issues/509)) ([6e02f11](https://github.com/SigNoz/components/commit/6e02f11df04623e5ca8b0bd36a93a09d3740cde4))
* **table:** remove Table and DataTable ([#471](https://github.com/SigNoz/components/issues/471)) ([ea0f65e](https://github.com/SigNoz/components/commit/ea0f65eb09c82f7fd5cd49f15d4a242af61a138c))
* **text-ellipsis:** remove TextEllipsis ([#473](https://github.com/SigNoz/components/issues/473)) ([d243c68](https://github.com/SigNoz/components/commit/d243c688f4281a017f9b38bcd5b34b4720fe6c4b))
* **toast:** accept an offset per edge on the Toaster ([#491](https://github.com/SigNoz/components/issues/491)) ([29cb801](https://github.com/SigNoz/components/commit/29cb801e468d996d78d268f03cc6e6361f3c7d69))
* **toast:** keep stacks clear of the page chrome with pageInset ([#525](https://github.com/SigNoz/components/issues/525)) ([0af67ae](https://github.com/SigNoz/components/commit/0af67aec3ff5fbf1e1ab744c14a9402b03e9c5c2))
* **typography:** add a textTransform prop ([#499](https://github.com/SigNoz/components/issues/499)) ([20e1e9b](https://github.com/SigNoz/components/commit/20e1e9b761570156075448c9ac2a2db491507d29))
* **typography:** let Typography.Link run an inline action ([#513](https://github.com/SigNoz/components/issues/513)) ([46b8e61](https://github.com/SigNoz/components/commit/46b8e61a257eb805507876475f0c1e183d166228))
* **typography:** rework the component ([#459](https://github.com/SigNoz/components/issues/459)) ([65733c0](https://github.com/SigNoz/components/commit/65733c08d9c3972a435a637bb07b019920e60521))


### Bug Fixes

* **deps:** cap @babel/core override below 8 ([#450](https://github.com/SigNoz/components/issues/450)) ([996180b](https://github.com/SigNoz/components/commit/996180b0770fcd23a53b6c0d73e5746d0f68288c))
* **drawer:** let arrow, Home and End keys bubble out of an inspector drawer ([#490](https://github.com/SigNoz/components/issues/490)) ([51989f8](https://github.com/SigNoz/components/commit/51989f870c61810246311d194ca66c7a07333517))
* **form:** keep a long inline message on one line under a narrow field ([#526](https://github.com/SigNoz/components/issues/526)) ([aa18f0f](https://github.com/SigNoz/components/commit/aa18f0f06eb8cb955daec41df10d992c59d6e31f))
* **select:** fade the disabled Select and Combobox trigger like Input ([#495](https://github.com/SigNoz/components/issues/495)) ([41a2053](https://github.com/SigNoz/components/commit/41a20537f264ee6f7103d183d0ffea07a7137bc1))
* **toast:** move the right stacks beside an open drawer ([#522](https://github.com/SigNoz/components/issues/522)) ([161b8f5](https://github.com/SigNoz/components/commit/161b8f5a7de1f93fbf4fdfa19e7f8f929621c19b))
* **ui:** address the Greptile findings left open in the drawer stack ([#486](https://github.com/SigNoz/components/issues/486)) ([960e6ec](https://github.com/SigNoz/components/commit/960e6ec66b8ea9e0fd9936de9d8916f00032b160))
* **ui:** drop className and style from Pill, Spinner, Tabs and Toaster ([#520](https://github.com/SigNoz/components/issues/520)) ([b7431ec](https://github.com/SigNoz/components/commit/b7431ec77aa59a1be2cbe4b374451c6deb2158d6))
* **ui:** keep a long chip label inside a narrow Combobox or Select chip ([#500](https://github.com/SigNoz/components/issues/500)) ([a13653b](https://github.com/SigNoz/components/commit/a13653b70ee81dff3ea4a759f89d8897b9ba020d))
* **ui:** keep component sizes without a box-sizing reset ([#521](https://github.com/SigNoz/components/issues/521)) ([db02472](https://github.com/SigNoz/components/commit/db02472fc6e73852c90283b2382fefd488c3f613))


### Performance Improvements

* avoid encoding intermediate source maps (&lt;a ([2f4f2ce](https://github.com/SigNoz/components/commit/2f4f2ce12821a86a783a770cf8e2c99dfa1b43b8))
* **typography:** mount the truncation tooltip only while the text is hovered ([#462](https://github.com/SigNoz/components/issues/462)) ([6321940](https://github.com/SigNoz/components/commit/6321940882034d5a339be21cc0f72b8b62fe2e02))
* **ui:** share the label truncation observers between components ([#461](https://github.com/SigNoz/components/issues/461)) ([63ba6d4](https://github.com/SigNoz/components/commit/63ba6d4bd07448c9479e8feec8c945b199eaf35e))


### Documentation

* **combobox:** say which user-event version picks a row in jsdom ([#494](https://github.com/SigNoz/components/issues/494)) ([87eca5f](https://github.com/SigNoz/components/commit/87eca5f07caabe96cb358f2a762cfb270622776b))
* **guidelines:** ask for one showcase story instead of a story per state ([#476](https://github.com/SigNoz/components/issues/476)) ([746f4e5](https://github.com/SigNoz/components/commit/746f4e5ffd16d99287ea82ba3b77857b470de02c))
* **guidelines:** match the rules to what review keeps accepting and add the bugs it keeps finding ([#479](https://github.com/SigNoz/components/issues/479)) ([85ce7b8](https://github.com/SigNoz/components/commit/85ce7b826d36023d3f75a6fe4a74d98118b1c215))
* **select, combobox:** drop the container step inside a Popover ([#506](https://github.com/SigNoz/components/issues/506)) ([3985867](https://github.com/SigNoz/components/commit/3985867e9534ff2c462a70457a886094cd2917df))


### Miscellaneous Chores

* **deps-dev:** bump the development-dependencies group across 1 directory with 21 updates ([#457](https://github.com/SigNoz/components/issues/457)) ([04eb80c](https://github.com/SigNoz/components/commit/04eb80c4dcd4b97b80c9993e94914b92ac314336))
* **deps-dev:** bump the development-dependencies group across 1 directory with 22 updates ([#448](https://github.com/SigNoz/components/issues/448)) ([2f4f2ce](https://github.com/SigNoz/components/commit/2f4f2ce12821a86a783a770cf8e2c99dfa1b43b8))
* **deps-dev:** bump the development-dependencies group across 1 directory with 3 updates ([#518](https://github.com/SigNoz/components/issues/518)) ([b59ece1](https://github.com/SigNoz/components/commit/b59ece1a0a73262527c6e313bb8c2926c875284f))
* **deps-dev:** bump the development-dependencies group with 16 updates ([#485](https://github.com/SigNoz/components/issues/485)) ([1571ab0](https://github.com/SigNoz/components/commit/1571ab03aef1f9e7aff6a3fc3e542576387cd721))
* **deps-dev:** bump the development-dependencies group with 18 updates ([#517](https://github.com/SigNoz/components/issues/517)) ([090dba4](https://github.com/SigNoz/components/commit/090dba4b2fc0fdd61de2ff8ac6c765bfea55c045))
* **deps:** bump chromaui/action from 18.14.1 to 18.14.3 ([#515](https://github.com/SigNoz/components/issues/515)) ([2995c34](https://github.com/SigNoz/components/commit/2995c34a8f6c8c13cf8fa3325dda924b6109715a))
* **deps:** bump glob and drop serve to fix audit ([#464](https://github.com/SigNoz/components/issues/464)) ([0121eb2](https://github.com/SigNoz/components/commit/0121eb26dce3cb2b9a44f3c81afe22493866bc59))
* **deps:** bump production dependencies and hold Base UI at 1.8.0 ([#519](https://github.com/SigNoz/components/issues/519)) ([316245d](https://github.com/SigNoz/components/commit/316245decfbd7bf7b21780ce78d74e5f8b0d03ad))
* **design-tokens:** bump package to 2.6.0 ([#487](https://github.com/SigNoz/components/issues/487)) ([2e5caf6](https://github.com/SigNoz/components/commit/2e5caf67a7ddb26df210c86668f44b44e1358620))
* **design-tokens:** bump package to 2.7.0 ([#523](https://github.com/SigNoz/components/issues/523)) ([5de6478](https://github.com/SigNoz/components/commit/5de64789421367b54eb7776380b67f3d778b625c))
* **design-tokens:** bump package to 2.8.0 ([#524](https://github.com/SigNoz/components/issues/524)) ([00457fc](https://github.com/SigNoz/components/commit/00457fcd52a6bc698764c6f2cf9b63fb485314e3))
* **lint:** clear the oxlint warnings and make every rule an error ([#501](https://github.com/SigNoz/components/issues/501)) ([6c23cc0](https://github.com/SigNoz/components/commit/6c23cc08b89f6f3be577f1ed4fc0dc793b10c89e))
* **lint:** drop the unused control-has-associated-label directive from the link tests ([#510](https://github.com/SigNoz/components/issues/510)) ([11894f8](https://github.com/SigNoz/components/commit/11894f893c268df94ebcdb6cef9936aaa81dde08))


### Tests

* **drawer:** keep the last payload while the drawer moves to another handle ([#493](https://github.com/SigNoz/components/issues/493)) ([dee8520](https://github.com/SigNoz/components/commit/dee852028ead5b6f86c766035598857eeebdab70))
* hide React act warnings unless SHOW_ACT_WARNINGS=1 ([#460](https://github.com/SigNoz/components/issues/460)) ([84feb36](https://github.com/SigNoz/components/commit/84feb36287338a49c21b62d7083ecc1637aa587a))


### Continuous Integration

* **chromatic:** set storybook base dir and externals, pin the action ([#481](https://github.com/SigNoz/components/issues/481)) ([69603ba](https://github.com/SigNoz/components/commit/69603ba847e244535a0687fb1ef1eb7d5073096c))

## [0.3.0](https://github.com/SigNoz/components/compare/v0.2.0...v0.3.0) (2026-10-09)


### ⚠ BREAKING CHANGES

* **alert-strip:** replace AnnouncementBanner with AlertStrip ([#444](https://github.com/SigNoz/components/issues/444))
* **resizable:** rework Resizable with an items API and saved layouts ([#441](https://github.com/SigNoz/components/issues/441))
* **command:** rework Command on Base UI with an items API ([#438](https://github.com/SigNoz/components/issues/438))
* **divider:** rework Divider with orientation, length and spacing props ([#436](https://github.com/SigNoz/components/issues/436))
* **slider:** rework Slider on Base UI with colours and add Slider.Range ([#435](https://github.com/SigNoz/components/issues/435))
* **select:** rework Select on Base UI with an items API ([#434](https://github.com/SigNoz/components/issues/434))
* **combobox:** rework Combobox on Base UI with an items API ([#433](https://github.com/SigNoz/components/issues/433))
* **dropdown:** require a search placeholder and stack above another library's modal ([#432](https://github.com/SigNoz/components/issues/432))
* **testing:** add @signozhq/ui/testing with ForceOpenProvider and PersistToastsProvider ([#431](https://github.com/SigNoz/components/issues/431))
* **progress:** rework Progress on Base UI with semantic colours, steps and an active state ([#427](https://github.com/SigNoz/components/issues/427))
* **toast:** replace the sonner wrapper with a Toast component ([#425](https://github.com/SigNoz/components/issues/425))
* **callout:** rework Callout and add Expandable, Closeable, CloseablePersisted and Link parts ([#424](https://github.com/SigNoz/components/issues/424))

### Features

* **alert-strip:** replace AnnouncementBanner with AlertStrip ([#444](https://github.com/SigNoz/components/issues/444)) ([5dda24a](https://github.com/SigNoz/components/commit/5dda24a035437aaaeb44313bce9037621d7c5b63))
* **callout:** rework Callout and add Expandable, Closeable, CloseablePersisted and Link parts ([#424](https://github.com/SigNoz/components/issues/424)) ([ce3b884](https://github.com/SigNoz/components/commit/ce3b884aa66381e710601d4b46111097abc15e37))
* **combobox:** rework Combobox on Base UI with an items API ([#433](https://github.com/SigNoz/components/issues/433)) ([c61ce7a](https://github.com/SigNoz/components/commit/c61ce7af3ee3dd961d87f97bb2ba1c95e63d125d))
* **command:** rework Command on Base UI with an items API ([#438](https://github.com/SigNoz/components/issues/438)) ([05b3db6](https://github.com/SigNoz/components/commit/05b3db6da4d7f33fc6450da5280f6ff3595d2dd1))
* **divider:** rework Divider with orientation, length and spacing props ([#436](https://github.com/SigNoz/components/issues/436)) ([ef02aed](https://github.com/SigNoz/components/commit/ef02aed5a6e7f1dece92958721a417e6e6de44c2))
* **dropdown:** require a search placeholder and stack above another library's modal ([#432](https://github.com/SigNoz/components/issues/432)) ([2348cb4](https://github.com/SigNoz/components/commit/2348cb46f761a898da697f62d5f790df044ee61d))
* **input:** input rework ([#437](https://github.com/SigNoz/components/issues/437)) ([c406770](https://github.com/SigNoz/components/commit/c406770dacefb709ba251d399088130aba9390f8))
* **progress:** rework Progress on Base UI with semantic colours, steps and an active state ([#427](https://github.com/SigNoz/components/issues/427)) ([827508f](https://github.com/SigNoz/components/commit/827508f4819fa72c0396e0bbf048a8b57ce729bb))
* **radio-cards:** add RadioCards and RadioCards.Multiple ([#442](https://github.com/SigNoz/components/issues/442)) ([0fed866](https://github.com/SigNoz/components/commit/0fed866c8e9ca601218392e98bc44cd3b51e9607))
* **resizable:** rework Resizable with an items API and saved layouts ([#441](https://github.com/SigNoz/components/issues/441)) ([ca0073d](https://github.com/SigNoz/components/commit/ca0073df5261da9fdce0954d507be0ebe25732ea))
* **select:** rework Select on Base UI with an items API ([#434](https://github.com/SigNoz/components/issues/434)) ([d5554b0](https://github.com/SigNoz/components/commit/d5554b003ec49671bea7f91828d8431c6f161605))
* **slider:** rework Slider on Base UI with colours and add Slider.Range ([#435](https://github.com/SigNoz/components/issues/435)) ([cba29c8](https://github.com/SigNoz/components/commit/cba29c8466a4e60b1d40e85d5d4f8187a4b30bc6))
* **testing:** add @signozhq/ui/testing with ForceOpenProvider and PersistToastsProvider ([#431](https://github.com/SigNoz/components/issues/431)) ([698796f](https://github.com/SigNoz/components/commit/698796f529a3438753a2ac70427cd1fa9945f0f5))
* **toast:** replace the sonner wrapper with a Toast component ([#425](https://github.com/SigNoz/components/issues/425)) ([13db388](https://github.com/SigNoz/components/commit/13db388495621f8851973f14e35bd4ccb6a15fa5))


### Bug Fixes

* **ui:** post-merge fixes for Badge, Pill, Button and Switch ([#443](https://github.com/SigNoz/components/issues/443)) ([0c07c36](https://github.com/SigNoz/components/commit/0c07c360444629521d05b1cd72b34ff07ac528ee))


### Documentation

* add AGENTS.md with CLAUDE.md symlink ([#393](https://github.com/SigNoz/components/issues/393)) ([4d7c4e0](https://github.com/SigNoz/components/commit/4d7c4e0313807852a937b4df38ef3002dee8bddf))
* **guidelines:** ban className and style props ([#423](https://github.com/SigNoz/components/issues/423)) ([733c8f5](https://github.com/SigNoz/components/commit/733c8f570b2cfee799e0b45fe102e38dfb4e948d))


### Miscellaneous Chores

* **deps-dev:** bump the development-dependencies group with 11 updates ([#428](https://github.com/SigNoz/components/issues/428)) ([60499a5](https://github.com/SigNoz/components/commit/60499a5040e31bb3b89b8f229497688ff34d6982))
* **design-tokens:** bump package to 2.3.0 ([#446](https://github.com/SigNoz/components/issues/446)) ([c8475f4](https://github.com/SigNoz/components/commit/c8475f479eedaefa96395f482571449c63eba727))
* **docs:** read ui source in storybook dev and compile stories with React Compiler ([#430](https://github.com/SigNoz/components/issues/430)) ([8255d64](https://github.com/SigNoz/components/commit/8255d64351ae07ec44415e241b6d6edee451a937))


### Continuous Integration

* **chromatic:** report main baselines on main at the merge commit ([#395](https://github.com/SigNoz/components/issues/395)) ([3161f6f](https://github.com/SigNoz/components/commit/3161f6f4d39f307bcc045c519cfbde7de0c6519c))
* **jsci:** run fmt, lint and type-check through primus workflows ([#445](https://github.com/SigNoz/components/issues/445)) ([e1febe7](https://github.com/SigNoz/components/commit/e1febe771e349846c53a3f6527ac91b711262436))

## [0.2.0](https://github.com/SigNoz/components/compare/v0.1.1...v0.2.0) (2026-10-01)


### ⚠ BREAKING CHANGES

* **button-group:** rework component on an items API with overflow ([#410](https://github.com/SigNoz/components/issues/410))
* **ui:** remove className and style overrides from the reworked components ([#411](https://github.com/SigNoz/components/issues/411))
* **calendar:** restructure calendar, move colours to semantic tokens and drop buttonVariants ([#409](https://github.com/SigNoz/components/issues/409))
* **dropdown:** add Dropdown on Base UI Menu and drop DropdownMenu ([#408](https://github.com/SigNoz/components/issues/408))
* **checkbox:** rework checkbox component ([#407](https://github.com/SigNoz/components/issues/407))
* **toggle:** drop the standalone Toggle component ([#406](https://github.com/SigNoz/components/issues/406))
* **toggle-group:** rebuild the segmented button on Base UI with an items API ([#400](https://github.com/SigNoz/components/issues/400))
* **switch:** rework switch component ([#405](https://github.com/SigNoz/components/issues/405))
* **tabs:** rework component on a single items API ([#399](https://github.com/SigNoz/components/issues/399))
* **radio-group:** rework component on a single items API ([#397](https://github.com/SigNoz/components/issues/397))
* **pill:** add Pill component built on a shared badge root ([#391](https://github.com/SigNoz/components/issues/391))
* **badge:** rework component with variant and color props ([#388](https://github.com/SigNoz/components/issues/388))
* **tooltip:** rework component on top of @base-ui/react ([#382](https://github.com/SigNoz/components/issues/382))
* **button-group:** The export of the button was migrated from /button to /button-group

### Features

* **badge:** rework component with variant and color props ([#388](https://github.com/SigNoz/components/issues/388)) ([c6d0f80](https://github.com/SigNoz/components/commit/c6d0f802054767d006f777d1ba51a5e49d823aa9))
* **button-group:** rework component on an items API with overflow ([#410](https://github.com/SigNoz/components/issues/410)) ([43aa6b0](https://github.com/SigNoz/components/commit/43aa6b0a9d43f8566d2aabba2ce6550d48829cc4))
* **button:** rework component on top of @base-ui/react ([#383](https://github.com/SigNoz/components/issues/383)) ([b3444b2](https://github.com/SigNoz/components/commit/b3444b22096b95467961f294f7a65634991abb99))
* **calendar:** restructure calendar, move colours to semantic tokens and drop buttonVariants ([#409](https://github.com/SigNoz/components/issues/409)) ([03055e1](https://github.com/SigNoz/components/commit/03055e1f34ecd4395d2aa630c5df13dde6627d85))
* **checkbox:** rework checkbox component ([#407](https://github.com/SigNoz/components/issues/407)) ([3509e3d](https://github.com/SigNoz/components/commit/3509e3d1c62ef6b9b2312d704feede2051e6265a))
* **dropdown:** add Dropdown on Base UI Menu and drop DropdownMenu ([#408](https://github.com/SigNoz/components/issues/408)) ([e4cb44a](https://github.com/SigNoz/components/commit/e4cb44a29f2eae3b36ff8921a38ece125707b8a0))
* **pill:** add Pill component built on a shared badge root ([#391](https://github.com/SigNoz/components/issues/391)) ([80c430e](https://github.com/SigNoz/components/commit/80c430edee0b63b1f9236296d79704882f6cfe36))
* **radio-group:** rework component on a single items API ([#397](https://github.com/SigNoz/components/issues/397)) ([b11b499](https://github.com/SigNoz/components/commit/b11b49942a3e68a70be328ac4f73d635fddae975))
* **react-compiler:** enable support for compiler ([#376](https://github.com/SigNoz/components/issues/376)) ([a34da63](https://github.com/SigNoz/components/commit/a34da63cc22094af0d2688485d60e227d5e0e63b))
* **spinner:** add new component ([#384](https://github.com/SigNoz/components/issues/384)) ([3d92ddd](https://github.com/SigNoz/components/commit/3d92dddf06d2c392eca88e9c2ac41196ba96a8f7))
* **switch:** rework switch component ([#405](https://github.com/SigNoz/components/issues/405)) ([14cbafd](https://github.com/SigNoz/components/commit/14cbafd5dbfa59f514fc57644c65277961432c94))
* **tabs:** rework component on a single items API ([#399](https://github.com/SigNoz/components/issues/399)) ([6e78128](https://github.com/SigNoz/components/commit/6e781287429e16db9b7926828419ba3cbd43a5c0))
* **toggle-group:** rebuild the segmented button on Base UI with an items API ([#400](https://github.com/SigNoz/components/issues/400)) ([7fc234c](https://github.com/SigNoz/components/commit/7fc234c8474535f9efc147e0944cfdf5ab6df623))
* **toggle:** drop the standalone Toggle component ([#406](https://github.com/SigNoz/components/issues/406)) ([aae1cba](https://github.com/SigNoz/components/commit/aae1cba257d0f9980e7c3d81ec4daab9cd5782c1))
* **tooling:** add @base-ui/react, storybook pseudo-states addon and vitest type checking ([#381](https://github.com/SigNoz/components/issues/381)) ([00322e6](https://github.com/SigNoz/components/commit/00322e6d80b20dc7f7f02594b8ae35ecb217d1d8))
* **tooltip:** rework component on top of @base-ui/react ([#382](https://github.com/SigNoz/components/issues/382)) ([94359cd](https://github.com/SigNoz/components/commit/94359cd0e7efdf55fddda43e74e4a4425a0dcd2a))
* **turbo:** add root test script ([#377](https://github.com/SigNoz/components/issues/377)) ([b6985ce](https://github.com/SigNoz/components/commit/b6985ced5b6f7f81046db652c2fd60201a1aeb74))
* **turbo:** add type-check script to packages ([#378](https://github.com/SigNoz/components/issues/378)) ([9724693](https://github.com/SigNoz/components/commit/97246930da57ba1882afdb0c803a42a5738a23fd))


### Bug Fixes

* **ui:** post-merge fixes for the component rework stack ([#412](https://github.com/SigNoz/components/issues/412)) ([245b398](https://github.com/SigNoz/components/commit/245b39895314d9b7fe1a0317449d784fde629634))


### Documentation

* **guidelines:** document the component-level JSDoc block ([#385](https://github.com/SigNoz/components/issues/385)) ([5a5d2b4](https://github.com/SigNoz/components/commit/5a5d2b4c39131526876e5f852d8bb87c4c98dacc))


### Miscellaneous Chores

* **deps-dev:** bump the development-dependencies group across 1 directory with 17 updates ([#422](https://github.com/SigNoz/components/issues/422)) ([d72af14](https://github.com/SigNoz/components/commit/d72af14146c938b588f86501a4f1f007e4916648))
* **design-tokens:** bump package to 2.2.0 ([#421](https://github.com/SigNoz/components/issues/421)) ([310df79](https://github.com/SigNoz/components/commit/310df7991259b546554e05936f316474dffb4686))
* **react-compiler:** fail CI on compiler bailouts in hardened components ([#390](https://github.com/SigNoz/components/issues/390)) ([1d05a54](https://github.com/SigNoz/components/commit/1d05a545ec56c92f5884f49404b306b16556210d))
* **skills:** remove component-docs-stories skill ([#389](https://github.com/SigNoz/components/issues/389)) ([f4aef6c](https://github.com/SigNoz/components/commit/f4aef6c22f3e399ab3f6b791e7f5fca9ed06f19f))
* **storybook:** update dependencies and fix audit ([#387](https://github.com/SigNoz/components/issues/387)) ([0770d0f](https://github.com/SigNoz/components/commit/0770d0fdcf460ebc3295aebece66033549f5d42e))


### Code Refactoring

* **button-group:** extract out of button component ([#380](https://github.com/SigNoz/components/issues/380)) ([0a05b3e](https://github.com/SigNoz/components/commit/0a05b3e7163144038cfc8fa5ac341c19abd429b1))
* **ui:** remove className and style overrides from the reworked components ([#411](https://github.com/SigNoz/components/issues/411)) ([8398ace](https://github.com/SigNoz/components/commit/8398ace07f99c60c4df469ea3fa3a1e9fe42a0d6))

## [0.1.1](https://github.com/SigNoz/components/compare/v0.1.0...v0.1.1) (2026-09-02)


### Features

* **oxlint:** add rule to avoid google translate mistakes ([#375](https://github.com/SigNoz/components/issues/375)) ([129b6e0](https://github.com/SigNoz/components/commit/129b6e0c802450c31230a8dc8e487f5c14655909))


### Bug Fixes

* **keyframes:** not recognizing the keyframe animation names ([#371](https://github.com/SigNoz/components/issues/371)) ([4fd36c7](https://github.com/SigNoz/components/commit/4fd36c7b384e22d9b06484fe4b7036d99676798a))


### Documentation

* **build:** add docs for build.md ([#364](https://github.com/SigNoz/components/issues/364)) ([5615fe2](https://github.com/SigNoz/components/commit/5615fe27c3d94efdddb860fe46915e424b4e40c1))
* **contributing:** add clear docs on how to contribute ([#365](https://github.com/SigNoz/components/issues/365)) ([0e8c8b0](https://github.com/SigNoz/components/commit/0e8c8b08051d076a084a8bfba5a446b929b913d6))


### Miscellaneous Chores

* **deps-dev:** bump @typescript/native-preview ([#373](https://github.com/SigNoz/components/issues/373)) ([a0abf29](https://github.com/SigNoz/components/commit/a0abf29043cffe6ab87054af267e3fab61f61a5f))
* **deps:** bump actions/setup-node from 6 to 7 ([#331](https://github.com/SigNoz/components/issues/331)) ([16a023c](https://github.com/SigNoz/components/commit/16a023c279111f5a30995ec0060441897ec7500a))
* **package:** bump august deps ([#374](https://github.com/SigNoz/components/issues/374)) ([34d67fc](https://github.com/SigNoz/components/commit/34d67fc731b8c2194e452b5299061da13a51ccb7))
* **vite:** ensure entries are single source to avoid mismatches ([#362](https://github.com/SigNoz/components/issues/362)) ([b40c710](https://github.com/SigNoz/components/commit/b40c71042a9ccd604e5753d2726e45537a2b700c))
* **vitest-vite:** bump vitest and vite-plugin-react ([#369](https://github.com/SigNoz/components/issues/369)) ([8334751](https://github.com/SigNoz/components/commit/833475181fd47526e2ec26e01439e294885d37cf))


### Code Refactoring

* **scss:** drop old index.css and rename css files to scss ([#363](https://github.com/SigNoz/components/issues/363)) ([ec9ab4d](https://github.com/SigNoz/components/commit/ec9ab4dd3437db8c3f785a1c19e1516bfec53451))


### Continuous Integration

* **release:** add way to release hotfix ([#360](https://github.com/SigNoz/components/issues/360)) ([a9c4807](https://github.com/SigNoz/components/commit/a9c480780f01d8ae25dc3ac31ef815c4c99b9ed3))
* **test-ui:** missing lint/format ([#359](https://github.com/SigNoz/components/issues/359)) ([736dddb](https://github.com/SigNoz/components/commit/736dddbfba64b5b039d6da7f97c0f7c6915a49f9))

## [0.1.0](https://github.com/SigNoz/components/compare/v0.0.23...v0.1.0) (2026-08-19)


### ⚠ BREAKING CHANGES

* **tabs:** The prefix was renamed from --tab to --tabs
* **radio-group:** The prefix was renamed from --radio to --radio-group

### Features

* **combobox:** rewrite entire component & add virtual support ([#251](https://github.com/SigNoz/components/issues/251)) ([7d2e99e](https://github.com/SigNoz/components/commit/7d2e99ef0634e89597b261dcfa607580534a8aa9))
* **css-vars:** add script to generate docs for css vars ([c351bfd](https://github.com/SigNoz/components/commit/c351bfd3379332d52fc79b54027ee5215cff4752))
* **input-number:** add input number component ([9bbdbed](https://github.com/SigNoz/components/commit/9bbdbed6ec42659db687ef901f6360f1ac5090d1))
* **pagination:** add flag to show total results text ([#317](https://github.com/SigNoz/components/issues/317)) ([460fb1b](https://github.com/SigNoz/components/commit/460fb1b3c70cd048cc5446376cc82246334185b8))
* **pagination:** add page size selector ([#261](https://github.com/SigNoz/components/issues/261)) ([a75e962](https://github.com/SigNoz/components/commit/a75e962740708b65a5006233f8028fca600b4fa1))
* **tabs:** add alignment prop to control tab list positioning  ([#277](https://github.com/SigNoz/components/issues/277)) ([b6d64ed](https://github.com/SigNoz/components/commit/b6d64edda551ef07d03d106356b75342afb118de))
* **tabs:** add tabBarLeftContent/tabBarRightContent extra content slots   ([#274](https://github.com/SigNoz/components/issues/274)) ([06abf33](https://github.com/SigNoz/components/commit/06abf3319c19748bba05e677b662a9c4b3f3f2e0))
* **ui:** add css vars on definition files ([369f575](https://github.com/SigNoz/components/commit/369f575b23918b099a07f52022244e162b4caf7d))


### Bug Fixes

* **command:** ensure all props are under css var & placeholder with correct color ([#344](https://github.com/SigNoz/components/issues/344)) ([20abcb8](https://github.com/SigNoz/components/commit/20abcb88279ae7fd0d6a689233e01bd9296aad90))
* **data-table:** broken type for icon component ([b75a65e](https://github.com/SigNoz/components/commit/b75a65e1e7e279f8af405bf2d4c27e1e0f03cd22))
* **pr-comments:** address PR comments ([cb32cae](https://github.com/SigNoz/components/commit/cb32cae187c05ec31c1fbd0c4c102261b37d19a8))
* **pre-release:** couple fixes in the UI ([#356](https://github.com/SigNoz/components/issues/356)) ([fbbbe88](https://github.com/SigNoz/components/commit/fbbbe88c879d1c666220800d4be2732d287e6e4b))
* **select:** exit animation causing bug ([b71b769](https://github.com/SigNoz/components/commit/b71b769cdf12e00722aca03bc6e77698b2af864d))
* **skeleton:** missing export ([830d1b6](https://github.com/SigNoz/components/commit/830d1b602ee5406b35b95be975a130c63d089c9a))
* **switch:** add isloading prop ([#272](https://github.com/SigNoz/components/issues/272)) ([00b82f7](https://github.com/SigNoz/components/commit/00b82f7276876c6a365d383768d811615b4ca2bc))
* **tabs:** center prefix/suffix icons in tab triggers ([#290](https://github.com/SigNoz/components/issues/290)) ([22c4dc3](https://github.com/SigNoz/components/commit/22c4dc323a170565346a121adb20ec995cd6c7d4))


### Documentation

* **breadcrumb-simple:** add dedicated mdx docs for BreadcrumbSimple ([#282](https://github.com/SigNoz/components/issues/282)) ([#291](https://github.com/SigNoz/components/issues/291)) ([587a756](https://github.com/SigNoz/components/commit/587a75664149ed1ae0bfb49d2627b6f72b042eb9))
* **ComboboxSimple:** add dedicated mdx docs for ComboboxSimple ([#292](https://github.com/SigNoz/components/issues/292)) ([aecaaba](https://github.com/SigNoz/components/commit/aecaaba7edb636a9aa11dde67a295b82fa29357e))
* **dialog:** add dedicated mdx docs for AlertDialog, ConfirmDialog, DialogWrapper ([#298](https://github.com/SigNoz/components/issues/298)) ([c4ea30f](https://github.com/SigNoz/components/commit/c4ea30fa7125d4d289126f0d03e01d5f259485f4))
* **drawer:** docs for drawer ([#301](https://github.com/SigNoz/components/issues/301)) ([312ca87](https://github.com/SigNoz/components/commit/312ca875f5934a8a07d17b8966a2240b6194395a))
* **dropdown-menu-simple:** add dedicated mdx docs for DropdownMenuSimple ([#293](https://github.com/SigNoz/components/issues/293)) ([ede9cc8](https://github.com/SigNoz/components/commit/ede9cc8754c466a931d2d277b6181d8be263dc24))
* **pagination:** add dedicated mdx docs and refactor Storybook stories ([#295](https://github.com/SigNoz/components/issues/295)) ([a50c722](https://github.com/SigNoz/components/commit/a50c722ff13dd9c6ec1255dccce4b48daf98d4d6))
* **popover:** adding docs for PopoverSimple ([#278](https://github.com/SigNoz/components/issues/278)) ([818d8c0](https://github.com/SigNoz/components/commit/818d8c0a4ff7e29ea446f898c575b58a37613f3b))
* **select:** adding docs for SelectSimple ([#279](https://github.com/SigNoz/components/issues/279)) ([24f0d19](https://github.com/SigNoz/components/commit/24f0d193ad7362e543de7b4d6f579345d1acd196))
* **storybook:** split stories into Primitive and Composed Components ([#266](https://github.com/SigNoz/components/issues/266)) ([ed539e8](https://github.com/SigNoz/components/commit/ed539e88e649fb359e16794c26a29801cbd005af))
* **tabs:** add dedicated mdx docs for TabsSimple ([#296](https://github.com/SigNoz/components/issues/296)) ([85dd105](https://github.com/SigNoz/components/commit/85dd10506f8a697ce579f20fe954611873a21f7c))
* **toggle-group-simple:** adding docs for ToggleGroupSimple ([#280](https://github.com/SigNoz/components/issues/280)) ([96fde38](https://github.com/SigNoz/components/commit/96fde382442626102c951f44efddee136a3fa449))
* **tooltip:** add dedicated mdx docs for TooltipSimple ([#281](https://github.com/SigNoz/components/issues/281)) ([7459221](https://github.com/SigNoz/components/commit/7459221bb62cb17ae6957251601952621e0aa813))
* **visual-testing:** update the visual testing doc ([#355](https://github.com/SigNoz/components/issues/355)) ([455e2a9](https://github.com/SigNoz/components/commit/455e2a9ce5ee80477bded66fd830a17df663b04b))


### Miscellaneous Chores

* **dependabot:** reduce spam of prs & add cooldown ([a4a5fc3](https://github.com/SigNoz/components/commit/a4a5fc3de40de157426d1697c0a1066258d8af65))
* **deps-dev:** bump @typescript/native-preview ([2db550f](https://github.com/SigNoz/components/commit/2db550f740f1bbc7ffbac920534e3feecb411e90))
* **deps-dev:** bump the development-dependencies group across 1 directory with 28 updates ([#313](https://github.com/SigNoz/components/issues/313)) ([6faef91](https://github.com/SigNoz/components/commit/6faef9130dd3ac430ecd61229a07699db56fb305))
* **deps-dev:** bump vitest from 4.0.18 to 4.1.0 ([4858c84](https://github.com/SigNoz/components/commit/4858c84d946de266af25149c99168078a6b19266))
* **deps:** bump actions/checkout from 6 to 7 ([f26fde5](https://github.com/SigNoz/components/commit/f26fde5ade0e7172b46b9620a4de78cdba7bf9f6))
* **deps:** bump deps to fix audit ([#349](https://github.com/SigNoz/components/issues/349)) ([49c295c](https://github.com/SigNoz/components/commit/49c295c821fd356ebc8444b27b773643ad092367))
* **deps:** bump googleapis/release-please-action from 4 to 5 ([#310](https://github.com/SigNoz/components/issues/310)) ([6d8712b](https://github.com/SigNoz/components/commit/6d8712b4ac22b4e7638206aa0793407ac9efbe62))
* **deps:** bump pnpm/action-setup from 4 to 6 ([#309](https://github.com/SigNoz/components/issues/309)) ([b9d2a7d](https://github.com/SigNoz/components/commit/b9d2a7df0277c860a04563de90fb23e6fbe6ee8d))
* **deps:** bump the production-dependencies group across 1 directory with 18 updates ([3f4a31f](https://github.com/SigNoz/components/commit/3f4a31feaa85460220b4b425249642a5363a24de))
* **deps:** bump the production-dependencies group across 1 directory with 21 updates ([4499a16](https://github.com/SigNoz/components/commit/4499a1624f716d3065fc9ee806bee5c46f60e4ea))
* **deps:** bump undici to fix audit ([#318](https://github.com/SigNoz/components/issues/318)) ([7a37aeb](https://github.com/SigNoz/components/commit/7a37aeb58efe3097dc6dd394c406ca9169a83176))
* **eslint:** drop unused package ([45f1a03](https://github.com/SigNoz/components/commit/45f1a03175d6d8d30e8cd693651326e621f7fea0))
* **release:** add docs to explain how release works ([#347](https://github.com/SigNoz/components/issues/347)) ([1e26234](https://github.com/SigNoz/components/commit/1e2623497aa1492dde40bdce846212d40fd1cc10))
* remove unused react-use to drop vulnerable js-cookie ([#307](https://github.com/SigNoz/components/issues/307)) ([1064330](https://github.com/SigNoz/components/commit/1064330502cfae483b6d78642cdfe16043087c5e))
* **tailwind-biome:** remove tailwind and biome ([24bdfd1](https://github.com/SigNoz/components/commit/24bdfd1380ae29ede698a70d5edd448f0c5d0b11))
* update tmp package to version 0.2.7 and add version constraint in package.json ([#308](https://github.com/SigNoz/components/issues/308)) ([45f950e](https://github.com/SigNoz/components/commit/45f950ee9f4cb288950062db18104edc373da3a3))
* update vitest ([#300](https://github.com/SigNoz/components/issues/300)) ([3be2e13](https://github.com/SigNoz/components/commit/3be2e1389ff9ff74f23251ce20f1e4cf7c14491e))


### Code Refactoring

* **alert-dialog:** ensure alert dialog vars can be overriden ([f14fffc](https://github.com/SigNoz/components/commit/f14fffcf8c4ba42c9e6cdb08197d9df487938243))
* **avatar:** add more css vars to allow overrides ([f4d87f8](https://github.com/SigNoz/components/commit/f4d87f833047ef1c6e681e7ed926f8de4b94a277))
* **button:** ensure internal vars are explicit declared ([8e03ea4](https://github.com/SigNoz/components/commit/8e03ea4e9f9e009cc46f1a8e782c2425e36b4de7))
* **input-number:** ignore issue with autoFocus ([0017e15](https://github.com/SigNoz/components/commit/0017e15f1d3ef11fde76a0eb612cf34292787417))
* **radio-group:** ensure vars has prefix of the component ([d41815c](https://github.com/SigNoz/components/commit/d41815ce45eeefcc09726651ce047e9a616cd46e))
* **skeleton:** fix lint ([9fb027a](https://github.com/SigNoz/components/commit/9fb027a09d12ee33ff098a0e7d994d6683527a46))
* **tabs:** rename prefix to tabs to match folder ([cac681d](https://github.com/SigNoz/components/commit/cac681d4b572f18dd9488ef50cb6296ea0be2e9c))


### Continuous Integration

* **chromatic:** try fix the issue with turbosnap not being enabled/computed ([#345](https://github.com/SigNoz/components/issues/345)) ([937c20a](https://github.com/SigNoz/components/commit/937c20a4ae234a0e5d8707c9c4a97998c7a18205))
* **chromatic:** update workflow to reduce snapshot count ([9a80d0c](https://github.com/SigNoz/components/commit/9a80d0c52d9f81846b9918827c489f10e878fff3))
* **test-ui:** run type-check ([59cf794](https://github.com/SigNoz/components/commit/59cf7940affdcfea49fc3fb2b7ccfaa6e7ba9b8e))
* **tokens-check:** ensure it only runs for changes of css ([99b82c8](https://github.com/SigNoz/components/commit/99b82c84669211c35998e63a4cc90eae4ac49c91))
* **visual-testing:** ensure push new commits didn't trigger visual testing twice ([c8b3f9f](https://github.com/SigNoz/components/commit/c8b3f9ffe8475213f1071d8eb6e8fed388caaa09))

## [0.0.23](https://github.com/SigNoz/components/compare/v0.0.22...v0.0.23) (2026-05-26)


### Features

* add avatar component ([727563a](https://github.com/SigNoz/components/commit/727563a3ccdbc0c4aff260eab88db1a8e9ae4801))
* **badge:** update badge to support closeable ([572f60b](https://github.com/SigNoz/components/commit/572f60b2ec1d8c0f21f2f3458ef1758c710fdbb7))
* **badge:** update badge to support closeable ([3ffb639](https://github.com/SigNoz/components/commit/3ffb6397946a4449718a1659445a585f5596ebab))
* **components:** add skeleton ([69c7ddb](https://github.com/SigNoz/components/commit/69c7ddbc022ce91d2220fefa7526b5a05dafef2f))
* **divider:** add divider component ([d4c0038](https://github.com/SigNoz/components/commit/d4c003870d7c084fcfb86409cd511a4d07c52c92))
* **divider:** add divider component ([232fa1b](https://github.com/SigNoz/components/commit/232fa1b3852270bfe58072550239ae767618ec43))


### Bug Fixes

* delete .css file ([23a100f](https://github.com/SigNoz/components/commit/23a100f630ea529762a5a3a77f49b7211ef5904c))
* isolate avatar only changes ([5cba09b](https://github.com/SigNoz/components/commit/5cba09b0716e54506bfe48cac883f5470551e87c))


### Miscellaneous Chores

* **main:** release 0.0.23 ([d7204c9](https://github.com/SigNoz/components/commit/d7204c94ed21768f31eaae9b3ffcd338936d533a))
* move .css to .scss ([9d32163](https://github.com/SigNoz/components/commit/9d321635480d9f6689273e06791cdee47f8172e5))
* remove .css and move to .scss ([d0587c3](https://github.com/SigNoz/components/commit/d0587c31ffbeba292c3bbcd0626b639092c4b101))


### Code Refactoring

* **avatar:** use module.scss instead of module.css ([848b530](https://github.com/SigNoz/components/commit/848b530e39c1cb8b5cd60d08a79aa3204c9a7912))


### Tests

* **badge:** move badge tests out of forward-ref test file ([#257](https://github.com/SigNoz/components/issues/257)) ([fcd523b](https://github.com/SigNoz/components/commit/fcd523bdf61b10ca8c2e0360c8f7ba91f0667cd4))

## [0.0.22](https://github.com/SigNoz/components/compare/v0.0.21...v0.0.22) (2026-05-22)


### Features

* **combobox-simple:** add keywords & fix search by label/displayName ([d15391a](https://github.com/SigNoz/components/commit/d15391a18e029ffbc6a0df7b9bc0dec5fd559b84))
* **select-combobox:** add loading prop ([779f944](https://github.com/SigNoz/components/commit/779f9441af68fa874978552a006807ffe7b8566d))


### Bug Fixes

* **combobox:** add data-slot attributes ([d44f8b7](https://github.com/SigNoz/components/commit/d44f8b7747cf09c77845bfc31c615dfb36d447f1))
* **combobox:** add disabled prop ([6119ad2](https://github.com/SigNoz/components/commit/6119ad205e20a55cf34f93a0efbd635e19c62c1b))
* **components:** ensure all components have uses forward ref ([f3dd554](https://github.com/SigNoz/components/commit/f3dd55448c0f020c0c1728bd324f316069c09dd1))
* **select:** remove container classname ([d3e85c1](https://github.com/SigNoz/components/commit/d3e85c19e82ceeb53a83c56fe88d214598960593))
* **slider:** added minor fixes related to marks in slider ([#249](https://github.com/SigNoz/components/issues/249)) ([456c575](https://github.com/SigNoz/components/commit/456c575761b7d5dda2dd3ed4469adf2cc563810f))
* update flex property to allow automatic sizing ([#250](https://github.com/SigNoz/components/issues/250)) ([e3abbcf](https://github.com/SigNoz/components/commit/e3abbcf124f10b8058e1bb1818aa3be755bc94bf))


### Miscellaneous Chores

* **deps-dev:** bump turbo from 2.9.12 to 2.9.14 ([#243](https://github.com/SigNoz/components/issues/243)) ([d5e0b74](https://github.com/SigNoz/components/commit/d5e0b74b7a88cf048e7c3f577459debf38e1ea1f))
* **deps:** bump ws from 8.19.0 to 8.20.1 ([aab281a](https://github.com/SigNoz/components/commit/aab281a53ece6df23ade1ee2e9fa5bc958c9c880))
* **package:** readme and export fixes ([a9f0aba](https://github.com/SigNoz/components/commit/a9f0aba420eb485b9473eb3887f217c2b463ebf2))


### Tests

* **documentation:** use root readme instead of package ui ([155a2a9](https://github.com/SigNoz/components/commit/155a2a9768b19df44b564e3901a8f7b7c6e77554))

## [0.0.21](https://github.com/SigNoz/components/compare/v0.0.20...v0.0.21) (2026-05-21)


### Features

* **components:** add breadcrumb ([#234](https://github.com/SigNoz/components/issues/234)) ([7ca4fd4](https://github.com/SigNoz/components/commit/7ca4fd488333e28f5c9db3a3ce97d0638e4dcca9))


### Bug Fixes

* added ui fixes in slider ([38b43ab](https://github.com/SigNoz/components/commit/38b43ab39a08e73a652798c934fb59d8962774e4))
* added ui fixes in slider ([77b28d2](https://github.com/SigNoz/components/commit/77b28d2256622ea1fc7b0c1532866612ea7fa68c))
* cursor pointer + event propagation issue ([ba2bdde](https://github.com/SigNoz/components/commit/ba2bdde4b5e3410c69cb705f125a531dd3e7df72))
* cursor pointer + event propagation issue ([9f2b6ab](https://github.com/SigNoz/components/commit/9f2b6abcdd56bfde1db2de5344a66db166df1da9))

## [0.0.20](https://github.com/SigNoz/components/compare/v0.0.19...v0.0.20) (2026-05-18)


### Features

* **button:** add ButtonGroup and forward native HTMLButtonElement attributes ([#229](https://github.com/SigNoz/components/issues/229)) ([f071df0](https://github.com/SigNoz/components/commit/f071df02893a7931db9689327bb56906a1bf3362))


### Miscellaneous Chores

* **deps:** update deps and pin deps ([#215](https://github.com/SigNoz/components/issues/215)) ([3eca205](https://github.com/SigNoz/components/commit/3eca2058481a7fdaccf5d2e1d6eea512c0101a48))
* update deps and other packages ([#222](https://github.com/SigNoz/components/issues/222)) ([49ac60e](https://github.com/SigNoz/components/commit/49ac60e6d31a23e0c689460939262b50d13f3659))

## [0.0.19](https://github.com/SigNoz/components/compare/v0.0.18...v0.0.19) (2026-05-11)


### Features

* **combobox:** add hints ([9bb5f09](https://github.com/SigNoz/components/commit/9bb5f099dec8a5aa9b96125780d0a1506019bbba))


### Bug Fixes

* **combobox:** adapt to have same size as input/button ([b783343](https://github.com/SigNoz/components/commit/b7833439b6dc61f56451e12a6317b15126b524fb))


### Code Refactoring

* **combobox:** better keyboard navigation & add placeholder for input ([04b75e1](https://github.com/SigNoz/components/commit/04b75e15a7200b7190e96ed6a6671e5230494b65))
* **tooltip:** renaming and new props ([465c488](https://github.com/SigNoz/components/commit/465c48872de031af1b2fd280dfa53786a166180c))

## [0.0.18](https://github.com/SigNoz/components/compare/v0.0.17...v0.0.18) (2026-05-08)


### Features

* **combobox:** add allowCreate and multiple props ([#210](https://github.com/SigNoz/components/issues/210)) ([0d3120b](https://github.com/SigNoz/components/commit/0d3120b7083c25e3dd2f42d3302221474e94eaa7))
* **path-export:** more export variations ([1b523fe](https://github.com/SigNoz/components/commit/1b523fec30c7846aeb2ad9d67744726681df160f))

## [0.0.17](https://github.com/SigNoz/components/compare/v0.0.16...v0.0.17) (2026-05-07)


### Bug Fixes

* **drawer:** docs suggesting wrong props ([266020f](https://github.com/SigNoz/components/commit/266020f8f2485989895e45dfc07bcc55ad21df39))
* **typography:** missing support for forward ref required for styled ([550e728](https://github.com/SigNoz/components/commit/550e728d509633703b7e75b638d06e866fcc903b))

## [0.0.16](https://github.com/SigNoz/components/compare/v0.0.15...v0.0.16) (2026-05-06)


### Bug Fixes

* **typography:** add role/tabIndex and better types for handlers ([9f72bbb](https://github.com/SigNoz/components/commit/9f72bbbf9067e6e0f97f87d56e2af8ab22e0a1a5))

## [0.0.15](https://github.com/SigNoz/components/compare/v0.0.14...v0.0.15) (2026-05-06)


### Features

* **components:** add slider ([#198](https://github.com/SigNoz/components/issues/198)) ([24b77c0](https://github.com/SigNoz/components/commit/24b77c0082d697a1cfd1a366a8631deb62638be1))


### Bug Fixes

* **readme:** missing readme on npm page ([#200](https://github.com/SigNoz/components/issues/200)) ([d36ab31](https://github.com/SigNoz/components/commit/d36ab31502a40c96c76da6b2e05ca26de77a648b))
* **typography:** add on click and mouse event handlers ([#203](https://github.com/SigNoz/components/issues/203)) ([6f35fcb](https://github.com/SigNoz/components/commit/6f35fcb8f4749c11980b38f9392d4703d25e4663))
* **typography:** missing compatibility css ([#201](https://github.com/SigNoz/components/issues/201)) ([ca63362](https://github.com/SigNoz/components/commit/ca63362c0b70aeec1098bc68e0b3b9c7d5f20d52))

## [0.0.14](https://github.com/SigNoz/components/compare/v0.0.13...v0.0.14) (2026-05-01)


### Features

* **components:** add progress component ([#193](https://github.com/SigNoz/components/issues/193)) ([5540b31](https://github.com/SigNoz/components/commit/5540b316fd1839a1ad367d6498dc1495785974b8))
* **components:** add typography component ([#188](https://github.com/SigNoz/components/issues/188)) ([19c2389](https://github.com/SigNoz/components/commit/19c2389ff1376e80662da445b50986b7427fa8c9))


### Miscellaneous Chores

* **deps-dev:** bump postcss from 8.5.8 to 8.5.10 ([#191](https://github.com/SigNoz/components/issues/191)) ([c00c48d](https://github.com/SigNoz/components/commit/c00c48db3b3f379817bac8f0b42b5a3062aeeee8))

## [0.0.13](https://github.com/SigNoz/components/compare/v0.0.12...v0.0.13) (2026-04-30)


### Bug Fixes

* **tabs-toggle-group:** reset css not being applied ([af3d70f](https://github.com/SigNoz/components/commit/af3d70f9f72f04878a79ba60c61927467d4c78f2))
* **token-reference:** using wrong variant of button ([7e82c11](https://github.com/SigNoz/components/commit/7e82c11ab83fb230ea931ac28013c1fa8354c541))

## [0.0.12](https://github.com/SigNoz/components/compare/v0.0.11...v0.0.12) (2026-04-30)


### Bug Fixes

* update component issues for button, callout and input ([#194](https://github.com/SigNoz/components/issues/194)) ([7830671](https://github.com/SigNoz/components/commit/78306719e63877eea2d6304ea64771ad8818125c))

## [0.0.11](https://github.com/SigNoz/components/compare/v0.0.10...v0.0.11) (2026-04-28)


### Bug Fixes

* **ui:** ensure all the component uses semantic-tokens ([518c8e5](https://github.com/SigNoz/components/commit/518c8e5a7819232e7dd03ea98d9e9b8f76979573))


### Miscellaneous Chores

* **deps:** bump lodash-es from 4.17.23 to 4.18.1 ([#167](https://github.com/SigNoz/components/issues/167)) ([2096973](https://github.com/SigNoz/components/commit/20969737da2513343cec70804b90d6e698b95587))

## [0.0.10](https://github.com/SigNoz/components/compare/v0.0.9...v0.0.10) (2026-04-22)


### Features

* **kbd:** add Kbd component ([793d88d](https://github.com/SigNoz/components/commit/793d88d34491686d6f5d819286a15a8e2bf6a22b))
* **kbd:** add Kbd component ([074b29a](https://github.com/SigNoz/components/commit/074b29a860ec9c9e85a616de7543f02aa4fa2aac))


### Bug Fixes

* **kbd:** use semantic tokens for colors ([7cf19c9](https://github.com/SigNoz/components/commit/7cf19c97f147c1c2f7813744aee4bb8706954513))


### Documentation

* **kbd:** add kbd.mdx ([a4a66f5](https://github.com/SigNoz/components/commit/a4a66f5c24571e5ffd2110e2220f60f1cdda1584))


### Miscellaneous Chores

* added primary color ([6b6f8eb](https://github.com/SigNoz/components/commit/6b6f8eb21f29eefabdfdabfb992a9ec7b527762e))
* updated kbd mdx ([76e8b77](https://github.com/SigNoz/components/commit/76e8b77cd26b0ff6bb6948237d2d03bb2bc96856))

## [0.0.9](https://github.com/SigNoz/components/compare/v0.0.8...v0.0.9) (2026-04-20)


### Bug Fixes

* **input:** missing box-sizing ([#177](https://github.com/SigNoz/components/issues/177)) ([872c7a4](https://github.com/SigNoz/components/commit/872c7a4da4860348e0aca8d8ed39ccf6d2ed63f2))

## [0.0.8](https://github.com/SigNoz/components/compare/v0.0.7...v0.0.8) (2026-04-20)


### Features

* **select:** add select component ([f14bf74](https://github.com/SigNoz/components/commit/f14bf74ad4a66c2a301e33c5236de7562f81d32a))
* **text-ellipsis:** add new component & add support to badge ([2e96a9b](https://github.com/SigNoz/components/commit/2e96a9b869d173135376f1e19417efa94ed685cd))


### Bug Fixes

* **button:** icon size should be square & add variables for each property ([3b49984](https://github.com/SigNoz/components/commit/3b4998446b7eb77f4b63bac3657693c27ee83de9))
* **components:** ensure all of them accepts className/id/testId ([f82dce4](https://github.com/SigNoz/components/commit/f82dce40f543666fadc75290612b00c0abd46736))
* **drawer:** expose width and more props ([c4d5e57](https://github.com/SigNoz/components/commit/c4d5e57b7b758a3020faf8751aadf623cef83687))


### Miscellaneous Chores

* **deps:** bump @chenglou/pretext from 0.0.4 to 0.0.5 ([cfbc4d4](https://github.com/SigNoz/components/commit/cfbc4d4f8ecd184da9538efec01837e78f85a5d8))

## [0.0.7](https://github.com/SigNoz/components/compare/v0.0.6...v0.0.7) (2026-04-08)


### Bug Fixes

* fixed the light mode colors for the action and dismiss btn in announcement banner ([31b86c0](https://github.com/SigNoz/components/commit/31b86c0f4916362125bd7d9e46552635425609c7))

## [0.0.6](https://github.com/SigNoz/components/compare/v0.0.5...v0.0.6) (2026-03-24)


### Features

* **css-modules:** migrate date picker ([3e8ba9a](https://github.com/SigNoz/components/commit/3e8ba9a8c5a22600de6a1d880e582dde54b3a561))
* **css-modules:** migrate dropdown menu ([662b7f8](https://github.com/SigNoz/components/commit/662b7f81972ecb4ef7b6d39862750c0cd145b298))
* **css-modules:** migrate pin list ([f5aee77](https://github.com/SigNoz/components/commit/f5aee77fd3f8dfbd7651949c8e0ef78a8060e11c))
* **css-modules:** migrate popover ([5cd4458](https://github.com/SigNoz/components/commit/5cd44586bc846190bdbb7d0513a07981381b3323))
* **css-modules:** migrate tabs ([bd20778](https://github.com/SigNoz/components/commit/bd20778d293d990a12f1a2c047e9d824ecd3e1dd))
* **css-modules:** migrate tooltip ([4f79174](https://github.com/SigNoz/components/commit/4f791745e13e42c18f34c85d4db2ff3dbbe11c3f))
* **deps:** remove unused deps & remove tailwind ([7295323](https://github.com/SigNoz/components/commit/7295323af7831cc36fb38c0217d178d3dbd3ddbf))


### Bug Fixes

* **combobox:** use popover component & support popover inside popover ([ba38938](https://github.com/SigNoz/components/commit/ba389384b9333ccf7fafcb17fc1c8eefaec840db))
* **data-table-stories:** remove story that causes build to fail from time to time ([37a0d01](https://github.com/SigNoz/components/commit/37a0d012439d7810c893fd4ff2e4af56e310eda0))
* **data-table:** remove margin on search icon ([d08a864](https://github.com/SigNoz/components/commit/d08a86451206b44fa4302bdfcfa3f19361cb31b4))
* **input:** allow more customization via css variables ([8d9126d](https://github.com/SigNoz/components/commit/8d9126d4e58e4409c882f3c6fb1974860d214dc4))
* **signozhq-icons:** use updated lib & remove lucide ([b00cd70](https://github.com/SigNoz/components/commit/b00cd700184f77fe67c877dd2467018edefff3c8))
* **tooltip:** explicit exports ([9ad148a](https://github.com/SigNoz/components/commit/9ad148abe90c6931d83cac0d5b831d3f0007c882))


### Documentation

* **readme:** add missing components ([d6b9c1b](https://github.com/SigNoz/components/commit/d6b9c1b3a3cb75294b4c407f12bf70c433eed52b))

## [0.0.5](https://github.com/SigNoz/components/compare/v0.0.4...v0.0.5) (2026-03-18)


### Features

* **announcement-banner:** add component ([633b74e](https://github.com/SigNoz/components/commit/633b74e308c5eb1fce8db95f62b752c19a0de611))


### Bug Fixes

* **components:** use new periscope tokens to align with figma ([355395c](https://github.com/SigNoz/components/commit/355395c7c4d7cc46f72a7b5c2c3900cc2714d4b8))


### Miscellaneous Chores

* **gitignore:** ignore yalc ([2eb6e0d](https://github.com/SigNoz/components/commit/2eb6e0d067b935387876051385900c95ccaff0d5))

## [0.0.4](https://github.com/SigNoz/components/compare/v0.0.3...v0.0.4) (2026-03-17)


### Features

* **badge:** to css modules & cleaned props ([a29633e](https://github.com/SigNoz/components/commit/a29633e5925a70ffa1c657348dc03395d1e6d54a))
* **button:** cleaned button component ([#130](https://github.com/SigNoz/components/issues/130)) ([c844745](https://github.com/SigNoz/components/commit/c844745f303d8deca3522f9f83c01750cbb2f92a))
* **button:** migrate button to css modules ([c9d7690](https://github.com/SigNoz/components/commit/c9d76907a31ff90b043cd0f21de2a5f1be312b1a))
* **checkbox:** export colors map & prop type ([b849c36](https://github.com/SigNoz/components/commit/b849c36f12284fb4524d6f8803c6f149c1836649))
* **checkbox:** migrate to css modules & better props ([09eb5b0](https://github.com/SigNoz/components/commit/09eb5b09e6badcdc2eff952845fed8d478872e66))
* **css-modules:** migrate calendar ([4543bd9](https://github.com/SigNoz/components/commit/4543bd9a83c6fb7fbee31cd949e1080e51686251))
* **css-modules:** migrate callout component ([c908b09](https://github.com/SigNoz/components/commit/c908b09c2d79f02c0dc75223f5b9459c674cfa7c))
* **css-modules:** migrate combobox ([e7ac0ae](https://github.com/SigNoz/components/commit/e7ac0ae0c51f4a9fb7467a02a2a12f28eb68f472))
* **css-modules:** migrate data-table ([0c560e3](https://github.com/SigNoz/components/commit/0c560e35f198cfd0a5232e770e1beba563d3c362))
* **css-modules:** migrate input ([36c1656](https://github.com/SigNoz/components/commit/36c1656e14d2f32471ad1cfaae4441a1fd12a776))
* **css-modules:** migrate pagination ([7c84ce2](https://github.com/SigNoz/components/commit/7c84ce29f3c2b5ce26dccf9fbca36d8796376bd7))
* **css-modules:** migrate radio group ([6ac27c1](https://github.com/SigNoz/components/commit/6ac27c10a12b7a0bdf357b2d66fbae80b3790cd2))
* **css-modules:** migrate resizable ([57ade06](https://github.com/SigNoz/components/commit/57ade06f1cf6f602ad45a90cf47ead2e5aad5b27))
* **css-modules:** migrate sonner ([e36ff3f](https://github.com/SigNoz/components/commit/e36ff3f0c15fea5f66472560e198b7aeff372d4e))
* **css-modules:** migrate switch ([f581a5d](https://github.com/SigNoz/components/commit/f581a5db7f14dee4c604af013fabbe16c2fe04ac))
* **css-modules:** migrate toggle-group and toggle ([36c871f](https://github.com/SigNoz/components/commit/36c871fbe8203ee00683c6556534d370cdb1aa4e))
* **css-modules:** migrated command & dialog components ([d153762](https://github.com/SigNoz/components/commit/d1537621d5f0f4999fb5e0ae476ad2ad56fc1aad))
* **drawer:** migrate to css modules ([e185304](https://github.com/SigNoz/components/commit/e1853041a88e241e0c5604e3cc528bc3067c186f))
* **drawer:** remove vaul in favor of reusing dialog & add animation to dialog ([67329a7](https://github.com/SigNoz/components/commit/67329a7e210af897909b79c0aed48d07d74065b1))
* **resizable:** update to v4 ([01e505e](https://github.com/SigNoz/components/commit/01e505e94076e8999f677f81215c76804f6d796b))


### Bug Fixes

* **button:** better icon sizes ([2e58230](https://github.com/SigNoz/components/commit/2e5823013c4e98ed0c801cc06839a51316155cca))
* **checkbox:** auto-assign id when is undefined ([44ac88d](https://github.com/SigNoz/components/commit/44ac88dcc5537882678bc6f9df0cd120a63d251d))
* **docs:** conflicts on heading and paragraph text sizes ([7b91f72](https://github.com/SigNoz/components/commit/7b91f723f2c04ff86ed7cfb254f5f478cd7133df))
* **input:** password icon use suffix instead of children ([0b36acf](https://github.com/SigNoz/components/commit/0b36acf401d4f68f41fd0a896bfede859ef58cb2))
* **input:** suffix/prefix with falsy don't erase value ([30bd739](https://github.com/SigNoz/components/commit/30bd7391bb414b0f5b99cd0f26a484c74a257f5e))
* **input:** use 2rem as height to match button height ([0c50d04](https://github.com/SigNoz/components/commit/0c50d04a76c035d06d111389cf7933a826494ea7))
* **peer-depencies:** wrong usage of peer dependency ([43267b6](https://github.com/SigNoz/components/commit/43267b68ef0127bf5638fadcce2c66649e04cbee))
* **spacing:** use values from design token ([2d88d76](https://github.com/SigNoz/components/commit/2d88d768f3bfd804a76a2c64d8b6b046f07cf3c4))
* **stories:** tests being broken & autodocs tag not allowed when have mdx ([ed7a408](https://github.com/SigNoz/components/commit/ed7a4085e8ce30e06e60668953598f34bc8281b4))
* **ui:** warnings during test-storybook ([5abcca0](https://github.com/SigNoz/components/commit/5abcca093cab9179c871eb6971bbc787ee377e00))


### Miscellaneous Chores

* **.vscode:** define formatter for scss files ([00d2677](https://github.com/SigNoz/components/commit/00d26773f666ddc89180248c187ae4019618a335))
* **docs:** remove experimental components from main page & update docs on how to use the lib ([ebc8fd1](https://github.com/SigNoz/components/commit/ebc8fd1b1fd6153bbf8535b490fa8092d2089c99))
* **tsgo:** use instead of tsc & typecheck-staged ([151a481](https://github.com/SigNoz/components/commit/151a48122940ce689707017fa9b3e2b995e02df7))


### Tests

* **data-table:** add basic testing ([64a8c04](https://github.com/SigNoz/components/commit/64a8c04f87d595520f830a67ad3d0d755f0e9d91))


### Continuous Integration

* **chromatic:** enable against next branch ([dbbcb34](https://github.com/SigNoz/components/commit/dbbcb343157509adafbfee3aedaeaa65f69594dd))
* **chromatic:** remove next from ci ([2776387](https://github.com/SigNoz/components/commit/2776387e71ebfa8b0150d9ed0b0b77e1bc5887e0))
* **chromatic:** removed unused if statement ([9d1d177](https://github.com/SigNoz/components/commit/9d1d177f48cd9864fda5c866a679a086d3d0e402))
* **workflows:** add support to cache pnpm ([9b913f3](https://github.com/SigNoz/components/commit/9b913f30514ec7fe88c7a3590d036163667bc6b4))
* **workflows:** be explicit with concurrency group and cancellation ([9988ed5](https://github.com/SigNoz/components/commit/9988ed53b3ae83acebd488cde4347103255f4bad))

## [0.0.3](https://github.com/SigNoz/components/compare/v0.0.2...v0.0.3) (2026-02-27)


### Features

* **storybook:** bump version of storybook to v10 ([#127](https://github.com/SigNoz/components/issues/127)) ([1128d80](https://github.com/SigNoz/components/commit/1128d809682ae6c7d9c222897c9766929ccee992))

## [0.0.2](https://github.com/SigNoz/components/compare/v0.0.1...v0.0.2) (2026-02-26)


### Features

* add an on reorder listener to notify parent component ([bfe9cbb](https://github.com/SigNoz/components/commit/bfe9cbba74a7f002fa30eecdecc8b837090a0a3a))
* add an on reorder listner to notify parent component ([b6e646c](https://github.com/SigNoz/components/commit/b6e646c52cb152512e7e1fcff69f3036e1ecfe2c))
* add calendar component and fix styles mismatch with shadcn ([2301c82](https://github.com/SigNoz/components/commit/2301c82114a9df0f4889b6b53cf0296c77478672))
* add resizable component ([#81](https://github.com/SigNoz/components/issues/81)) ([4dcf0a5](https://github.com/SigNoz/components/commit/4dcf0a522f9e493882ba7181b8f6cbcfac9db220))
* add scroll to view functionality to data table ([aa7fd6b](https://github.com/SigNoz/components/commit/aa7fd6b88c8f6362ec1eec5c516efabc8bcf670a))
* add sonner component ([3b4043b](https://github.com/SigNoz/components/commit/3b4043bce32b43e278fca65b9977cef7f69a5ba9))
* add sonner component ([970ce8e](https://github.com/SigNoz/components/commit/970ce8e15d427cb6e6ac8e6d8fb008e9f2863be1))
* add story for icons library ([#58](https://github.com/SigNoz/components/issues/58)) ([d0de5c0](https://github.com/SigNoz/components/commit/d0de5c0bc12d501e0a1d41ecf04cd728f41bd69f))
* add support for generating non-shadcn component in the components library ([c761037](https://github.com/SigNoz/components/commit/c7610377157793b622a82f380ad342be2220a772))
* add table virtualization stories ([9d39163](https://github.com/SigNoz/components/commit/9d39163e7fe572aefa7a9db0a06ab68a2f0e2fbb))
* add table virtualization stories ([4f9b53a](https://github.com/SigNoz/components/commit/4f9b53a34f2053f7ea082ded57e9dba118a4b2ee))
* added client side pagination ([2294218](https://github.com/SigNoz/components/commit/229421851710419b111bfc16da618419babfaeed))
* added column ordering support with browser events ([c12bf95](https://github.com/SigNoz/components/commit/c12bf9576797848007d76b7fd84c9b1b6dbb4455))
* added column resizing, sorting and local preferences ([0a046db](https://github.com/SigNoz/components/commit/0a046db65be28d8838f6b7a25aff4268d45b9eae))
* added global filtering column filtering and column pinning ([ff22ec9](https://github.com/SigNoz/components/commit/ff22ec949b09b9033a1f085c0989a7049070344f))
* added new component for command palette ([#93](https://github.com/SigNoz/components/issues/93)) ([279e0e4](https://github.com/SigNoz/components/commit/279e0e4401e2610e8d72a4d808d96d3789548699))
* added pagination persistence ([4b95355](https://github.com/SigNoz/components/commit/4b9535597a182b83d261473835ce0bf8264aefc6))
* added row and cell interactions with smooth scroll and persistance ([055191a](https://github.com/SigNoz/components/commit/055191a85f475c632e8bacdf712e48aed4c05484))
* added row expansion with accessiility ([2b8cc65](https://github.com/SigNoz/components/commit/2b8cc65bc902f8ddbaec205e00febfc1d3116800))
* added row selection with accessiility ([2412417](https://github.com/SigNoz/components/commit/24124179a063ea7fa1c67372f8ad11080fd1451b))
* added server side pagination and infinite scroll ([d01480a](https://github.com/SigNoz/components/commit/d01480a4059276f4047ebffcc57f98cad581c245))
* added variables ([3171282](https://github.com/SigNoz/components/commit/317128263c1ca3b43fd957a23be42318db1e3085))
* basic table scaffolding using shadcn and tanstack table ([e6d182b](https://github.com/SigNoz/components/commit/e6d182b5247f0010f78c5317de5329c2ca716886))
* build the tabs component (primary and secondary) ([#36](https://github.com/SigNoz/components/issues/36)) ([056bed7](https://github.com/SigNoz/components/commit/056bed79f1a9791ef25bc3fcfd449d86dc8d063e))
* button component + all variants + light / dark mode + storybook story ([349d0ab](https://github.com/SigNoz/components/commit/349d0abd612c7115430536ebbf89f36abaa63e7e))
* button component + all variants + light / dark mode + storybook story ([8d35d23](https://github.com/SigNoz/components/commit/8d35d23c0e54c5a8e4313340c2967079e09d5a19))
* calendar component ([e248bce](https://github.com/SigNoz/components/commit/e248bcebf252f64d243ca14f6d27a3aea30fe7f1))
* calendar component and stories ([da57c64](https://github.com/SigNoz/components/commit/da57c64cb9cbfacda55a1d757965058e9ef7a583))
* Callout (Alert) component ([#56](https://github.com/SigNoz/components/issues/56)) ([662b77c](https://github.com/SigNoz/components/commit/662b77c1de9ab9ee02bb1c8b8a0fd82707b0a72a))
* checkbox init ([8c7b771](https://github.com/SigNoz/components/commit/8c7b771fdfe1f106354473333efe158933e0e8dd))
* checkbox story added ([e8e3f98](https://github.com/SigNoz/components/commit/e8e3f98acac72ada8e613c0c9cd901a8c5773643))
* checkbox wrapper added ([2a6f59f](https://github.com/SigNoz/components/commit/2a6f59f3052b0b5208ad26b44bcb57670b810260))
* clean up ([4274864](https://github.com/SigNoz/components/commit/42748649388b885b38ff0a2ac39858f29cc5faf1))
* clean up ([4860af2](https://github.com/SigNoz/components/commit/4860af21ac74c6d7f4016672023cf2a9bfb2ea44))
* code fix ([aa0cb5f](https://github.com/SigNoz/components/commit/aa0cb5fde69496ed19d1fdaa3698ef9a061221af))
* code fix ([0a906fb](https://github.com/SigNoz/components/commit/0a906fba62353a0d5bb9acb2cde34c14ddef79cb))
* component documentation in storybook ([#60](https://github.com/SigNoz/components/issues/60)) ([66f2a35](https://github.com/SigNoz/components/commit/66f2a355c0eed206f7a80aaf187615821d9cd279))
* css fix ([4744e5a](https://github.com/SigNoz/components/commit/4744e5aa28a367f7f51eccc4174646e0b717cea3))
* custom generator empty component support ([79d4506](https://github.com/SigNoz/components/commit/79d4506770d0611d3154fbf885b18ab9e3b58b2e))
* date picker component ([dcaa408](https://github.com/SigNoz/components/commit/dcaa4083bacb7a6546de4446ac7af252ca6c0f54))
* **design addon:** added button figma preview with design addon ([9e845e4](https://github.com/SigNoz/components/commit/9e845e4424aa463b41ea01a3cb948050487e50d8))
* **design addon:** added button figma preview with design addon ([6867374](https://github.com/SigNoz/components/commit/686737408c8464a4c13b7afbb722c0f505567aca))
* dropdown menu component ([#99](https://github.com/SigNoz/components/issues/99)) ([c93cfed](https://github.com/SigNoz/components/commit/c93cfed38d9f336482ae6a2e4f3467ceb2b06393))
* enhance table component with height and overflow functionality ([86f4828](https://github.com/SigNoz/components/commit/86f48283e04e074e6e05564689095fd0eedad955))
* implement alert dialog component based on designs ([#97](https://github.com/SigNoz/components/issues/97)) ([1bab4b4](https://github.com/SigNoz/components/commit/1bab4b4c27a9f1d88594ba4facd881af1a33f1ca))
* improved table stories ([4fd14f7](https://github.com/SigNoz/components/commit/4fd14f7dcd6ab9d2a1e57937874242ec3a911bfb))
* initial setup for components library ([103ad68](https://github.com/SigNoz/components/commit/103ad68ce6f21ca983fbcd504dd008e9d06812e1))
* initial setup for components library ([#2](https://github.com/SigNoz/components/issues/2)) ([dcefd7f](https://github.com/SigNoz/components/commit/dcefd7ffeddb822d7aadf5b8a32d3dc516976941))
* pagination basic UI ([5ae23db](https://github.com/SigNoz/components/commit/5ae23dbd12a76d039183f074ee0870f664c06c30))
* pagination component ([ab8e86d](https://github.com/SigNoz/components/commit/ab8e86de5ae12a9a26918b848fb0d98637c6c80f))
* pagination component ([42e14fb](https://github.com/SigNoz/components/commit/42e14fb59d8d5a7c860ea3863f776fe7fddbde80))
* pin list component ([#111](https://github.com/SigNoz/components/issues/111)) ([4fb7558](https://github.com/SigNoz/components/commit/4fb7558c1a8f222e975e26f51a4a4876f4cd4bbc))
* pnpm update ([7777132](https://github.com/SigNoz/components/commit/7777132c92a2d87217d099a85315ffb575091016))
* radio group init ([6fd78b8](https://github.com/SigNoz/components/commit/6fd78b82a30c8a45c65738291afafbf0b637c953))
* radio group init ([0af69b5](https://github.com/SigNoz/components/commit/0af69b57925a6de775ba73f04831fb64ac3da8a7))
* radio story added ([1637d6d](https://github.com/SigNoz/components/commit/1637d6d9daa776c8c07a5f9c74be08b795689fce))
* redesign storybook for badge component ([390b8cb](https://github.com/SigNoz/components/commit/390b8cb6c7beef035418cf7cd18bd9d7016ea1a0))
* redesign storybook for badge component ([4cfb20e](https://github.com/SigNoz/components/commit/4cfb20eb50223dfd79636e4322a50a1d3711f1f4))
* remove console log, clean up pr ([824ecfc](https://github.com/SigNoz/components/commit/824ecfc1d47f1db099f2bc2f0eaf99c98f706300))
* searchable dropdown added ([#102](https://github.com/SigNoz/components/issues/102)) ([2de3b82](https://github.com/SigNoz/components/commit/2de3b82fa12dc28e9b9cc8f736f68d9b0d6cf8ee))
* segemented controls init ([5c0a48d](https://github.com/SigNoz/components/commit/5c0a48da0c9a2bfa24667720828247eaf559b4db))
* setup chromatic ([#22](https://github.com/SigNoz/components/issues/22)) ([26f0cc1](https://github.com/SigNoz/components/commit/26f0cc117ddfdc1a503143212a8f6845d36f126c))
* setup design tokens stories and overall improvements ([#23](https://github.com/SigNoz/components/issues/23)) ([a6a12d5](https://github.com/SigNoz/components/commit/a6a12d5756a19fa90fcd968f94853b377726db49))
* setup light/dark mode and themes and configure colors ([7dcefe2](https://github.com/SigNoz/components/commit/7dcefe2af922651f0a944d7c54b886a55e8e9979))
* setup light/dark mode and themes and configure colors ([d72859e](https://github.com/SigNoz/components/commit/d72859e15cfb4388efecc250fc3932b720afbd81))
* setup mode and theme support using tailwindcss v4 ([#47](https://github.com/SigNoz/components/issues/47)) ([4c1991e](https://github.com/SigNoz/components/commit/4c1991e0fe8ae90fbb82dc8d5a77ca87f30b0e61))
* setup the updated color palette ([157d6be](https://github.com/SigNoz/components/commit/157d6be123a5439247abbf507c770ce6b8c0781b))
* setup typescript check, prettier, eslint, conventional commits, prevent push to main branch ([#8](https://github.com/SigNoz/components/issues/8)) ([f98f94f](https://github.com/SigNoz/components/commit/f98f94f30d47e6fe908f368bbaaca3a5f594929d))
* show overlay update ([fb7d244](https://github.com/SigNoz/components/commit/fb7d24426a8e1f32c770a8df419eb03b19164416))
* single package ([#120](https://github.com/SigNoz/components/issues/120)) ([be2ccfa](https://github.com/SigNoz/components/commit/be2ccfa0b73187f5d92bf9bcb8e7ed371f186e94))
* switch story added ([531f0d6](https://github.com/SigNoz/components/commit/531f0d6d9f59d67de9bec73a9404830304a5e0c3))
* table component ([6019677](https://github.com/SigNoz/components/commit/6019677384863c5358c0e4fd45e000dedef0e7cd))
* **table:** add IntersectionObserver-based load-more ([b8afe15](https://github.com/SigNoz/components/commit/b8afe1572050acaf6133fff8605e36a168e0b92e))
* Tooltip component ([#57](https://github.com/SigNoz/components/issues/57)) ([d62b4c7](https://github.com/SigNoz/components/commit/d62b4c77bc3422b9b52ca264d0833e1c910d1f3a))
* update codeowners ([148cb1f](https://github.com/SigNoz/components/commit/148cb1fc0ad496f6df621e1da842769dfc381496))
* update design-token version and colors story ([9d6cc55](https://github.com/SigNoz/components/commit/9d6cc55212167e839a8fa9912d546cf6554931d6))
* update docs css ([63c724d](https://github.com/SigNoz/components/commit/63c724db953871706746fbf071eaca110deb870e))
* update figma ([d6d9149](https://github.com/SigNoz/components/commit/d6d9149d7bb840eb3f3f83f0f16428a707db14a5))
* update lock ([32ab45b](https://github.com/SigNoz/components/commit/32ab45bdab3c5705096269d0b80dc4d44a258f58))
* update package and changeset ([c1078cf](https://github.com/SigNoz/components/commit/c1078cfab64964d61f36c3ffada7d73bb3b90308))
* update storybook ui ([d0ffad9](https://github.com/SigNoz/components/commit/d0ffad99965146152976364e1c6c85d7136cbe87))
* update storybook ui ([3aaa532](https://github.com/SigNoz/components/commit/3aaa532a80b6bc836bc0861dd95a84d74a41fdaf))
* update style ([5c7207c](https://github.com/SigNoz/components/commit/5c7207ca58643e9cae6288507278181976d5df3c))
* update style ([9779e6d](https://github.com/SigNoz/components/commit/9779e6dee2a17e252c31482874de4a17d7b61d27))
* update table component ([140c45a](https://github.com/SigNoz/components/commit/140c45a0f84f44d382fa37fc96c36a75797a6243))
* update toggle group stories ([7a90bfa](https://github.com/SigNoz/components/commit/7a90bfa365b3d648a76f44279a4399ce4521f068))
* update versions of packages ([c6ee81c](https://github.com/SigNoz/components/commit/c6ee81cdfe7e9d2f983bf5f16d4bdc1ce84de431))
* update versions of packages ([33296c0](https://github.com/SigNoz/components/commit/33296c0c52b4a6437e5ceae88a575829044846b1))
* updated yaml ([456d1f4](https://github.com/SigNoz/components/commit/456d1f48aa5f4851d1e72126170665cac611b755))
* upgrade tailwindcss to v4 ([#46](https://github.com/SigNoz/components/issues/46)) ([28ab0f0](https://github.com/SigNoz/components/commit/28ab0f0cbca1380e3e7c2cdcc12ac676a14a62aa))
* upgraded components to periscope-v2 ([b3b2e96](https://github.com/SigNoz/components/commit/b3b2e963105804eaf0fc7871350df7a7c99d4a3d))
* upgraded global.css for docs ([aa9b018](https://github.com/SigNoz/components/commit/aa9b018d7cff4da821d9f590e420ccdca21561d2))
* virtualization and bug fixes ([242ac45](https://github.com/SigNoz/components/commit/242ac4563e2bdaab0f812eaaa80e6b9b312ca11c))
* vqa updates badges ([ba144e6](https://github.com/SigNoz/components/commit/ba144e62b496e6979fe482ca39f3b2bdd6da6873))
* vqa updates dialog width ([a30eead](https://github.com/SigNoz/components/commit/a30eeadab6fb0838085ec298ba6afaab58d52cca))


### Bug Fixes

* action button fix ([77c3981](https://github.com/SigNoz/components/commit/77c39810a945a8ef37dd5ddf847aa0cbffec00be))
* add build configuration to tailwind-config package and export global.css ([efad247](https://github.com/SigNoz/components/commit/efad2473b12446dd9930fe467924317ba54159fe))
* add build configuration to tailwind-config package and export global.css ([0dcc0d1](https://github.com/SigNoz/components/commit/0dcc0d1fab326965dd868dd29a578280ea5198ba))
* add build configuration to tailwind-config package and export global.css ([fc003d2](https://github.com/SigNoz/components/commit/fc003d2fc810e4cfb9cecbfd16e005d0f9508bb1))
* add props to control drawer programatically ([96f3f4d](https://github.com/SigNoz/components/commit/96f3f4dc5d19d6293902bba7cfa0319723ca84ce))
* add props to control drawer programatically ([68c1a84](https://github.com/SigNoz/components/commit/68c1a84e8e08c57e17f16a64687df01a2afbcc19))
* added fixes for dialog, tabs and paginations ([39117cb](https://github.com/SigNoz/components/commit/39117cbd7caf5d6a871ae3fa644dc7a3f408c806))
* base styles overriding tailwind styles ([bc5c594](https://github.com/SigNoz/components/commit/bc5c594ba7f1b6a2bf3fb004c011dfaa54fb3fcc))
* bg color in drawer ([54abed1](https://github.com/SigNoz/components/commit/54abed16796a099b5a2b9fc12c297168db762102))
* changed release workflow code ([#104](https://github.com/SigNoz/components/issues/104)) ([b4390a8](https://github.com/SigNoz/components/commit/b4390a8b5606f150c7d7c370c54465a8990b705c))
* cleanup redudant css ([6bffc48](https://github.com/SigNoz/components/commit/6bffc483b5b319db4fe93bac28da9d490b151288))
* commit message file as the ci failed ([#105](https://github.com/SigNoz/components/issues/105)) ([d8e35d1](https://github.com/SigNoz/components/commit/d8e35d1d2c9276d838c665284353d410d90cb943))
* dark mode fix ([f0ec956](https://github.com/SigNoz/components/commit/f0ec95623b01f5082f7c2d74ff1139197e117fb6))
* drag and reorder issue - revert and fix ([3146d9a](https://github.com/SigNoz/components/commit/3146d9a5f8964c87228e2f797bac3be332113565))
* enforce typecheck only on staged files ([1e5e1da](https://github.com/SigNoz/components/commit/1e5e1da5a0576f32f807c92463d89a0f89608b15))
* enforce typecheck only on staged files & update vscode settings and extensions files ([aea9af3](https://github.com/SigNoz/components/commit/aea9af3d8fedfcb4b743d25f4f9efcc1fb201639))
* failing package generator ([36218ec](https://github.com/SigNoz/components/commit/36218ecefe2f4f1363b38af12d72b50e0bacb4b4))
* Feedback and enhancement ([a5b76ba](https://github.com/SigNoz/components/commit/a5b76ba376e775073058d8f7538cee074745654d))
* fix the components consumption issue ([#62](https://github.com/SigNoz/components/issues/62)) ([3d1ea52](https://github.com/SigNoz/components/commit/3d1ea5206678f5c441e50b0e2fb5ddc412d795cd))
* fix the dark color issue and improve drawer component ([#82](https://github.com/SigNoz/components/issues/82)) ([7f0dad1](https://github.com/SigNoz/components/commit/7f0dad1db85f5abb9179e562550fb65e419c8b98))
* fix the failing build + update pnpm-lock.yaml ([#38](https://github.com/SigNoz/components/issues/38)) ([fb8cb7a](https://github.com/SigNoz/components/commit/fb8cb7a05238dfb85d1ab69d053274bce6f226d7))
* fix the failing package generator ([1a95f43](https://github.com/SigNoz/components/commit/1a95f43135581b81e43f8e8b208cd4bb5839be85))
* header visibility ([8222dab](https://github.com/SigNoz/components/commit/8222dab320f426dbd65da4dbbb0f6aecd9894485))
* import global.css in consumer packages ([62233b8](https://github.com/SigNoz/components/commit/62233b87591e0f36cbec60b9890d020284865dd2))
* improve calendar story controls and remove buttonVariant ([07d4a09](https://github.com/SigNoz/components/commit/07d4a09681ecaa66c19c583ac492b5213100b7cd))
* improve the colors story and adjust based on the updated color palette ([849d13f](https://github.com/SigNoz/components/commit/849d13f42f885087b3e3a0f0439c2172b4a3a4eb))
* minor fix in column resizing ([f253578](https://github.com/SigNoz/components/commit/f2535784b4b0839da8d9d21f2bf0586fb7a4140b))
* minor refactor related to table export ([6b488b1](https://github.com/SigNoz/components/commit/6b488b170944f7d4db03562b8b7648412b1b70d5))
* minor refactor related to table export ([9b89bfd](https://github.com/SigNoz/components/commit/9b89bfd8a7454106ad0a96f23ee48853feadb345))
* minor refactor related to table export ([1f58136](https://github.com/SigNoz/components/commit/1f58136023e726d0ff2eb482c55f93c249d326b1))
* misc fixes in component library ([383ba86](https://github.com/SigNoz/components/commit/383ba8648a02a9903e090834702291e4c65dff2a))
* misc fixes in component library ([897b886](https://github.com/SigNoz/components/commit/897b886ac1da44881a3d02f6e9b45de69e0a7754))
* **packages:** missing packages on extra files ([1320e59](https://github.com/SigNoz/components/commit/1320e595d1486dacffc31716aa5a3d941e02fd04))
* Post VQA changes ([#61](https://github.com/SigNoz/components/issues/61)) ([37a309c](https://github.com/SigNoz/components/commit/37a309c6a41fb24bd8692d9cc485b207c3542cfa))
* properly inject css in button and input ([a18c56c](https://github.com/SigNoz/components/commit/a18c56ced2bff00456360aaf818013e91af2f729))
* reordering issue and stories ([5e3bf06](https://github.com/SigNoz/components/commit/5e3bf06000e1866d78f3b7fc9872b8512221d86e))
* sonner icon fix ([48946b9](https://github.com/SigNoz/components/commit/48946b95111cffab486894b6a3e9ca2a725b5868))
* **table:** avoid unused var in IO guard for CI ([26d1e47](https://github.com/SigNoz/components/commit/26d1e47aa2f08fe785546faa8138dc8cbc9db965))
* **table:** guard scrollTo in SSR/Chromatic to avoid component error ([b37e68b](https://github.com/SigNoz/components/commit/b37e68bc642309857c59f7e53bd92571814e31c6))
* **table:** silence storage errors in non-browser env; fix virtualization story height ([75b2c6f](https://github.com/SigNoz/components/commit/75b2c6f38e3982598d4e722735c13690bd768172))
* update story ([f988242](https://github.com/SigNoz/components/commit/f9882427a2fea5e248df11b3ac42823a378102ae))
* updated pnpm ([5eef679](https://github.com/SigNoz/components/commit/5eef67912716e336c2fb9f1829d9c7e5ce54c8e4))
* updated popover styles ([13f0867](https://github.com/SigNoz/components/commit/13f08675fb0e790f7efcf77bc4faab2c84723079))
* virtualisation column resizing issue ([b46139e](https://github.com/SigNoz/components/commit/b46139eae161dc6d55a3ff651f532ea43d8249f9))


### Styles

* border radius ([edadfe5](https://github.com/SigNoz/components/commit/edadfe517079e692f72b70d67c68773d20b3a883))


### Miscellaneous Chores

* add .gitignore for packages ([ccfd765](https://github.com/SigNoz/components/commit/ccfd765caadfc99e7fb47aa9b2de8e2c700a073f))
* add alert dialog wrapper ([955a7d9](https://github.com/SigNoz/components/commit/955a7d9b46a723be693a62b4aac25de96a4f58cc))
* add changeset for @signozhq/table minor release ([be0d2d6](https://github.com/SigNoz/components/commit/be0d2d61a611e7fd3d0e2829394d66956f90c7f5))
* add changeset for table height functionality ([4c188bc](https://github.com/SigNoz/components/commit/4c188bc85e16c79df5a38ea4a18be7d7a95973e9))
* add codeowners file ([fc114a7](https://github.com/SigNoz/components/commit/fc114a727b9196c351be01acbd21b51e3b7d7270))
* add CODEOWNERS file ([db08ebc](https://github.com/SigNoz/components/commit/db08ebcb46a29ac00f71ae68da483fc2c70fba34))
* add floating drawer style ([4f91c30](https://github.com/SigNoz/components/commit/4f91c30600fcc05c47bbc8d1417343bfdf2bfcd0))
* add height and width for panel and drawer ([d4392e4](https://github.com/SigNoz/components/commit/d4392e4c7ab96101fef43283c5d4ba0b7fe83c12))
* add prettier and eslint as recommended extensions ([68e3e18](https://github.com/SigNoz/components/commit/68e3e18018103bcb7fdcc7d36965e579f72a3a38))
* add proper changeset for table height functionality ([9f75a56](https://github.com/SigNoz/components/commit/9f75a56e7509cbc255812d500aac0d4b93892f2e))
* add table container class and update package version ([a1f941c](https://github.com/SigNoz/components/commit/a1f941cb7dd4e431018166bc63d4c8e640cc3e2e))
* add table id to infinite scroll story ([739ccfd](https://github.com/SigNoz/components/commit/739ccfde8f09c01d8284133603c3bd088ccb6e5d))
* added table stories ([51397db](https://github.com/SigNoz/components/commit/51397dbc9f13aa443f54f0cd42355c50fe569264))
* added table stories ([54738dd](https://github.com/SigNoz/components/commit/54738dd30a7e0a98ad2dc06879e970089c372860))
* alert dialog init ([f7e40e5](https://github.com/SigNoz/components/commit/f7e40e543040ac97340541fe330910897bb3feb5))
* badge init ([c5408c1](https://github.com/SigNoz/components/commit/c5408c1da30aeb330e083795c61e5b1b6b742879))
* badge init ([a147128](https://github.com/SigNoz/components/commit/a1471288a040018194eada369aa0eb70ab863f30))
* badge stories added ([bd7e5d3](https://github.com/SigNoz/components/commit/bd7e5d3b22cc4f9bf154e4ce194e25e7484652ef))
* change tailwind.config.js type to module in package.json ([f857318](https://github.com/SigNoz/components/commit/f8573180c3262aa7c0da82dae9fab52d85f04167))
* checkbox color support added ([c8ec202](https://github.com/SigNoz/components/commit/c8ec2024e143ae1b1d7413f7f315c35ca5978c89))
* code cleanup ([17bfcc6](https://github.com/SigNoz/components/commit/17bfcc6aa8302ba638e94ede11db306073e08833))
* configure global css light/them variables ([d8f4311](https://github.com/SigNoz/components/commit/d8f4311a4559c5ddb7f1a618ba6c8c56dd6a518f))
* configure the colors from design tokens in tailwind ([#14](https://github.com/SigNoz/components/issues/14)) ([f198b63](https://github.com/SigNoz/components/commit/f198b6362be133178ffcc5fad1380d09c313fdec))
* delete alert-dialog ([06bb025](https://github.com/SigNoz/components/commit/06bb025758b9f7cebced8055624cbe3272c5b9f9))
* **deps-dev:** bump vite from 5.4.10 to 5.4.12 ([#32](https://github.com/SigNoz/components/issues/32)) ([071e930](https://github.com/SigNoz/components/commit/071e93076d5b7828e8a9a2edabca0b458abe801f))
* **deps-dev:** bump vite from 5.4.18 to 5.4.19 ([#52](https://github.com/SigNoz/components/issues/52)) ([c1b515f](https://github.com/SigNoz/components/commit/c1b515fa17e57ac0aa9eb4b994c7e36d1aff94c5))
* **deps:** bump @eslint/plugin-kit from 0.3.1 to 0.3.4 ([cc6367e](https://github.com/SigNoz/components/commit/cc6367e1fa4c0877d0523bcf0efe56bce47530aa))
* **deps:** bump @eslint/plugin-kit from 0.3.1 to 0.3.4 ([488d476](https://github.com/SigNoz/components/commit/488d4765e9c5fa512e9d9470ffcd24146e02ffba))
* **deps:** bump nanoid from 3.3.7 to 3.3.8 ([#29](https://github.com/SigNoz/components/issues/29)) ([a529c72](https://github.com/SigNoz/components/commit/a529c725c15e8cd881bab36db4114d8db5a929f3))
* **deps:** bump path-to-regexp from 2.2.1 to 3.3.0 ([#25](https://github.com/SigNoz/components/issues/25)) ([bcc5e27](https://github.com/SigNoz/components/commit/bcc5e2786af62917ad17096669af5d92140dd61c))
* dialog init ([c0526e4](https://github.com/SigNoz/components/commit/c0526e48bd8075f56b3c76b681471573242e0746))
* dialog top height fix ([6efa27e](https://github.com/SigNoz/components/commit/6efa27efdae1c0944f841d8eee89b68cc480b072))
* dialog top height fix ([6857a74](https://github.com/SigNoz/components/commit/6857a7493394df92b93e4e35c2c075f2510418d4))
* drawer init ([366c87c](https://github.com/SigNoz/components/commit/366c87c7ad7a7fc2070e91a41b2b9a60dfda8e45))
* drawer wrapper and story addec ([4d171ed](https://github.com/SigNoz/components/commit/4d171ed1f709e84f816dd18941c3c30721e3f7ad))
* enable controls panel ([5d7921a](https://github.com/SigNoz/components/commit/5d7921ad00382b450626951ac351508c428ba3a4))
* fix cross spawn vulnerability ([5e581e9](https://github.com/SigNoz/components/commit/5e581e92fe2f00b2bc292082ad820d0b3ecdd58f))
* fix cross spawn vulnerability ([3956ba3](https://github.com/SigNoz/components/commit/3956ba357a8615295449464963d86065e4df9fd1))
* fix drawer ([515ce3a](https://github.com/SigNoz/components/commit/515ce3a10c0efa8682fbd474dcd3894144fb06a7))
* fix drawer ([cee9d96](https://github.com/SigNoz/components/commit/cee9d960c169a58391ae7ef1ea1807c170b81a3f))
* fix outline styles ([64dcb30](https://github.com/SigNoz/components/commit/64dcb30c1e90e48b3afa3fd6be46434fd4709758))
* fix radio button color ([dee14a4](https://github.com/SigNoz/components/commit/dee14a477d8f11fa46347f6a5f7a43b3d5efe09f))
* fix semver related vulnerability ([727659b](https://github.com/SigNoz/components/commit/727659b53dde9dc197cdfa8a7eb12f1c7855f70c))
* fix semver related vulnerability ([3fd0b78](https://github.com/SigNoz/components/commit/3fd0b7847f44a28bbf302d79be57dc262cc03492))
* fix tmp related vulnerability ([67abe19](https://github.com/SigNoz/components/commit/67abe199a33b41387a1cc493ef2a74ced9cface5))
* fix tmp related vulnerability ([67abe19](https://github.com/SigNoz/components/commit/67abe199a33b41387a1cc493ef2a74ced9cface5))
* fix tmp related vulnerability ([e4f2b9c](https://github.com/SigNoz/components/commit/e4f2b9c075971590e112689a2fdfa17ed0735b56))
* fixed version issue and updated lock file ([25e87e5](https://github.com/SigNoz/components/commit/25e87e5e13d89358f364f41389ff18e94a9eb3f6))
* generator script text improved i.e. empty -&gt; component from scratch ([3413dc3](https://github.com/SigNoz/components/commit/3413dc3419b493562b151c9060f16f893a508ac8))
* improve button component UI (use colors from design tokens) ([#17](https://github.com/SigNoz/components/issues/17)) ([6de9364](https://github.com/SigNoz/components/commit/6de9364d9a62d8e2ea6704e3f21db862fb9765af))
* improve the story template ([#9](https://github.com/SigNoz/components/issues/9)) ([29360f0](https://github.com/SigNoz/components/commit/29360f0734f97e68e67d546688da15fddc39ecd0))
* minor changes ([f9e05f8](https://github.com/SigNoz/components/commit/f9e05f8b45ceeba523bec8a26390dbcb93a7226b))
* minor changes to stories in radio ([38661b8](https://github.com/SigNoz/components/commit/38661b8ec6e67d083c76147f1f9cc05d2dac3a8d))
* minor fix ([94068aa](https://github.com/SigNoz/components/commit/94068aa10157cb764278355d2c68bd266fb5f788))
* minor refactor ([ad8f7a6](https://github.com/SigNoz/components/commit/ad8f7a65b4fc86aafabbdbee7822d7e7e070d206))
* minor refactor ([e29ca02](https://github.com/SigNoz/components/commit/e29ca02c857ed8f152628c83b84b3a0f5bdbca00))
* minor refactor ([0333a85](https://github.com/SigNoz/components/commit/0333a8567413cf1271d4fe70ef20bd78463e7749))
* minor refactor ([68da292](https://github.com/SigNoz/components/commit/68da292d61633a453eb53238ce32fd1ec3152c34))
* minor ui change ([4ca77ca](https://github.com/SigNoz/components/commit/4ca77cafc6cb2ef635fc3b0fe9ecaa943e57f81b))
* overall cleanup ([#12](https://github.com/SigNoz/components/issues/12)) ([6507d5d](https://github.com/SigNoz/components/commit/6507d5d96fd600ddf73bcd539e9f0e5e615d2f65))
* pnpm install ([9a27554](https://github.com/SigNoz/components/commit/9a2755482f304c6a666139a74d368642ca6c7c07))
* pnpm install ([f58b01b](https://github.com/SigNoz/components/commit/f58b01b000754ee69ec175b68f393eb804e383b3))
* pr comments ([083aeb8](https://github.com/SigNoz/components/commit/083aeb889cc79333065e59e3a3357ea37b4f62e8))
* **PR review:** removed unused code ([00b7ef5](https://github.com/SigNoz/components/commit/00b7ef5837a4f14c8c7232af0e34d8a9f97e0b61))
* radio button icon fix ([c08dfe6](https://github.com/SigNoz/components/commit/c08dfe65be881ed3249045462286d67c32d52018))
* radio color support added ([0e3612c](https://github.com/SigNoz/components/commit/0e3612ce149f9acd2d2ebb70cf5ab3ad1dbd87dd))
* radio label added ([dd1163b](https://github.com/SigNoz/components/commit/dd1163b04c76fb4efa48962515ce3e245ebf1440))
* remove additional resize marker present ([bcdfe62](https://github.com/SigNoz/components/commit/bcdfe62dc5c4fcf8ab96e27a7768af58f1af1471))
* remove the table story ([#70](https://github.com/SigNoz/components/issues/70)) ([42f5197](https://github.com/SigNoz/components/commit/42f519705a5cbcd040c0f564ee57c8734a1dc1f7))
* remove the unnecessary styles from index.css ([55dc6db](https://github.com/SigNoz/components/commit/55dc6db45cbff11d0f531d38e913e08843d4dc9f))
* remove Vite boilerplate style ([054b788](https://github.com/SigNoz/components/commit/054b788f0e5327c73b26c273d1dc6807fea2aea7))
* rename packages playground dev script ([b6c493f](https://github.com/SigNoz/components/commit/b6c493f02e0ea628cce7a5cb91cfac9416d34198))
* segmented control rename ([874cc27](https://github.com/SigNoz/components/commit/874cc27d81e35ac706ea3e35b54922517c68d9b6))
* style fixes ([a21ef1f](https://github.com/SigNoz/components/commit/a21ef1f6809c32f196c142a48f9e9649c7278235))
* switch color support added ([3eca2ed](https://github.com/SigNoz/components/commit/3eca2ed7eebd89a632cf90abda1e7a305daba407))
* switch init ([366fd7b](https://github.com/SigNoz/components/commit/366fd7bbf6524db0a4f09421e94f5c3bbecf52a3))
* switch made vanilla derivate ([e773946](https://github.com/SigNoz/components/commit/e773946678be822e41ad5099c4a5241c69f29708))
* update alert dialog stories ([ff7b99a](https://github.com/SigNoz/components/commit/ff7b99a85c74248ab1d4039a03f9158b2d1c1481))
* update alert-dialog stories ([47d5cda](https://github.com/SigNoz/components/commit/47d5cdad326c04efcad73c05c9ff55bca68353e8))
* update alert-dialog stories ([54afc95](https://github.com/SigNoz/components/commit/54afc95cab3456b947733fa49290119fee87ef6a))
* update badge stories ([8023a63](https://github.com/SigNoz/components/commit/8023a63facd1125581d0716669ed91881992ab5b))
* update dialog stories ([6c91be2](https://github.com/SigNoz/components/commit/6c91be282453d905159c8f60d63a38878ffc4ca9))
* update dialog stories ([b9a050f](https://github.com/SigNoz/components/commit/b9a050ff99a246be166e5329773c74e52ef13554))
* update dialog story for widths ([9fa37f2](https://github.com/SigNoz/components/commit/9fa37f23dd441b51505a392d36d00599ab68ebea))
* update dialog to function as alert dialog ([56de1ea](https://github.com/SigNoz/components/commit/56de1ea542dba87c9f04e9859894c2aa27192635))
* update drawer story ([4b1d27b](https://github.com/SigNoz/components/commit/4b1d27b0d6473bb36d413338f93fe28d7339365d))
* update esbuild ([#43](https://github.com/SigNoz/components/issues/43)) ([d97a012](https://github.com/SigNoz/components/commit/d97a0129b9f1c8cf5a4844e3f1c92f57eef166d2))
* update package version ([8324002](https://github.com/SigNoz/components/commit/8324002eca4b559b8c4aa72228b6e766ca16420c))
* update package version ([4558c41](https://github.com/SigNoz/components/commit/4558c419c9b387566af3a59ade285784ce43b23c))
* update packages playground ([267a2f2](https://github.com/SigNoz/components/commit/267a2f2dc5a00d59139a4cce0c65799c7af3607f))
* update packages playground ([b082630](https://github.com/SigNoz/components/commit/b082630339c78b5be507b47aff977a280d3169fb))
* update readme ([4bfc547](https://github.com/SigNoz/components/commit/4bfc54737cc53c96f18dc72d9fda63b79d5d52f2))
* update readme ([ab009a4](https://github.com/SigNoz/components/commit/ab009a4e609376f58e8e99c7b43e6cff083065f3))
* update repo link in readme ([5dc097d](https://github.com/SigNoz/components/commit/5dc097daf713bbc277a1cb43fcd847c9a54d05f5))
* update settings to autoformat on saving files ([e44b2b6](https://github.com/SigNoz/components/commit/e44b2b6b504b637327d11b0171cbc3519d3f8dd8))
* update the readme ([3a2e319](https://github.com/SigNoz/components/commit/3a2e3196ed59484bf4f9fdae3a5371e5e21b1c93))
* upgrade button's tailwindcss to v4 + use css based tailwind colors config ([487caf4](https://github.com/SigNoz/components/commit/487caf4e7b0f695a01806cb12ea66758044bffea))
* upgrade button's tailwindcss to v4 + use css based tailwind colors config ([161c037](https://github.com/SigNoz/components/commit/161c037688a82a630cf09e31fe48b89b4fd4a7ae))
* upgrade button's tailwindcss to v4 + use css based tailwind colors config ([ee094fe](https://github.com/SigNoz/components/commit/ee094fefd7fdb86eb0539bc2897f0033ec44abb1))
* upgrade storybook and add preview.js ([ff577fe](https://github.com/SigNoz/components/commit/ff577fe70984eb7597181ba8cc1f07a7f6cc5ab6))
* version packages ([#106](https://github.com/SigNoz/components/issues/106)) ([22bfc9e](https://github.com/SigNoz/components/commit/22bfc9e2d7a1069cb294ce459dc051b84f0608f0))
* vqa drawer add panel type ([c89ac39](https://github.com/SigNoz/components/commit/c89ac393c7c87332a727324e0d1979d93f145e5a))
* vqa updates dialog style fix ([f0b6d8f](https://github.com/SigNoz/components/commit/f0b6d8f33de8220cf1a8a63dff4c77fc4fb1e4a8))
* wrap input and button classNames in cn ([a7c6dee](https://github.com/SigNoz/components/commit/a7c6deed589273c4c3bb54a9c8c12246d6b8a234))


### Code Refactoring

* chore: refactor button component to support primary / secondary / ... colors ([fee829d](https://github.com/SigNoz/components/commit/fee829d5ebdff80f9312d126a7b285bf7693e3fb))
* chore: refactor button component to support primary / secondary / ... colors ([968431e](https://github.com/SigNoz/components/commit/968431e43fdfc103ccc4146184b6633d768d5dae))
* fix the components consumption issue by updating the button and input packages to use tsup for builds ([#37](https://github.com/SigNoz/components/issues/37)) ([225b3c8](https://github.com/SigNoz/components/commit/225b3c89a0045742a1c498586ba20e43b550a687))
* upgrade input component tailwindcss to v4 ([db1c65f](https://github.com/SigNoz/components/commit/db1c65f2aaeeb2565d70e8d2d239a3284fcac7e5))
* upgrade storybook tailwindcss to v4 ([7c1e18e](https://github.com/SigNoz/components/commit/7c1e18e3f938b7126f62c07c3ca8ccc8e5fcce45))


### Continuous Integration

* **release-please:** be specific instead of trying generic release type ([dd1d024](https://github.com/SigNoz/components/commit/dd1d024c2746fd8c94d0b2de3dbdf697c1782afd))
* **release-please:** release-type instead of just type ([decd7f8](https://github.com/SigNoz/components/commit/decd7f8e036e26db23ab13cc778138640865cdb8))
* **release-please:** try fix illegal characters ([#125](https://github.com/SigNoz/components/issues/125)) ([acb2c80](https://github.com/SigNoz/components/commit/acb2c80da871b66fcc5fe84eb21608b2bf1168f8))
* update release workflow permissions and pnpm version ([#103](https://github.com/SigNoz/components/issues/103)) ([a3bacd1](https://github.com/SigNoz/components/commit/a3bacd13d2d1c70a5d26929a28c71c893b8b4321))
