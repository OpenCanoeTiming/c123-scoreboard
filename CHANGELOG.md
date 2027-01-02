# Changelog

## [4.0.0](https://github.com/OpenCanoeTiming/c123-scoreboard/compare/v3.5.4...v4.0.0) (2027-01-02)


### ⚠ BREAKING CHANGES

* the board needs c123-server 2.x. It does not work with the legacy server 0.12.x; with that one stay on v3.5.4.

### Features

* a value that is not final pulses ([#231](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/231)) ([5658108](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/5658108912151d35ed2f41452db89b485e556dc1)), refs [#221](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/221)
* **assets:** show nothing where the operator removed an image ([#251](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/251)) ([5d5376f](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/5d5376fc4a07081ce0df4fafc00b87eb3106abb1))
* **board:** dim the whole board without a connection ([#230](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/230)) ([57235fa](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/57235fad45bc7f497e6362af24eccefbcc4a53f6))
* client configuration and remote control over /ws/client ([#185](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/185)) ([e3718fc](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/e3718fc8b124ac39c4c19cdc59c53b59165ea20a))
* clock and tier-3 harness with the first synthetic fixture ([#151](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/151)) ([#175](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/175)) ([61c5f5c](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/61c5f5cf52de200481afc4310d2ad54100db0159))
* club and nation in the name cell of a results row ([#233](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/233)) ([81aa79a](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/81aa79a361255bba997f32d02881b79529ac20fb))
* entity store with hydration and per-field deltas ([#156](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/156)) ([#173](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/173)) ([e418bf6](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/e418bf6c3e4edb00e512a71e39ec27d1e5a95c7d))
* keep the finished race on the board until the next start ([#198](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/198)) ([9998595](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/99985956e367062c4f2f8c4867df83636470e75e))
* live switch, the board runs on the new server ([#165](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/165)) ([#187](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/187)) ([a81c3b6](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/a81c3b689159cf8275147779ed831d232daf7bb3))
* real-race check of the board against a replaying server ([#188](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/188)) ([512659e](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/512659e32a3778f3d8609447f7a4ea0ac972c90b))
* route the remaining timing sites through the Clock ([#163](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/163)) ([#183](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/183)) ([496b6f3](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/496b6f3b447f1fa11e2c7e8f95cabe00a66985e5))
* store applies removals, scope replace and event change ([#159](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/159)) ([#178](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/178)) ([91bc8fd](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/91bc8fd937d1b21acc7ed56491c31db9f66bc71b))
* the Q mark at the end of the name cell of a qualified row ([#234](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/234)) ([7f3f0bf](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/7f3f0bf39b7cfd667d891b1a763f3e616f7dc0bf))
* transport with REST hydration, /ws handshake and liveness ([#160](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/160)) ([#179](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/179)) ([6f3c13d](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/6f3c13d45401a94c7f75dee707125f54d4f131a8))
* view-model on-course row and display lifetimes under the Clock ([#162](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/162)) ([#181](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/181)) ([66bb27a](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/66bb27aaaf5593b84e8b4d769ae6097b3c7089d6))
* view-model results, Phase choice and labels ([#161](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/161)) ([#180](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/180)) ([cb79bd5](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/cb79bd51a7a220483f8d971fc20520c663c6e4ba))
* walking skeleton, a fixture rendered through store and BoardView ([#158](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/158)) ([#177](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/177)) ([8f863fc](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/8f863fcaa2758beee682975a154abbc7f65e0f5c))


### Bug Fixes

* board boundary above the view-model; new handshake after a buffered event change ([#239](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/239)) ([4441784](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/4441784c286bd5aa9b08d2f40509e826620f9ee8))
* board retry keeps the connection; pause resets; no emptied store as live ([#241](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/241)) ([8fc8619](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/8fc8619071a9d450177b33920916b49f2fa9fdef))
* customTitle changes the board title again ([#200](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/200), part 3) ([#203](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/203)) ([1d03dc4](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/1d03dc48d5c987fef7c46e67dc9cfd5bd0caa69b))
* **discovery:** scan only the page's own subnet ([#250](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/250)) ([e790345](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/e790345512be65958c87a778f00eb3fce943a707))
* featured row skips the start queue and honours ?category= ([#182](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/182)) ([#184](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/184)) ([c91cb54](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/c91cb5478918b19357ce61967d7b464cbd6f8e43))
* normalise a server URL behind a TLS proxy as the tablet does ([#219](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/219)) ([d1f2a7c](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/d1f2a7c4e882c4e875007b1899ed84acc8a9c3bf))
* on an asOf tie the Phase choice shows the later Phase ([#190](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/190)) ([525f44f](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/525f44f1a57af6f703a85fd4df6b0dbe722fc676))
* on-course number is running time plus penalties ([#204](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/204)) ([ca8b68c](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/ca8b68cf0a3635e2e82149e05e559ee13f900d74))
* pulse a results row only after the finish; mark provisional under reduced motion ([#232](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/232)) ([2f334f8](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/2f334f8e20e5cf736710ef7f8650e920a3553362))
* scale the scaled ledwall layout from its measured height ([#186](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/186)) ([06ab7e4](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/06ab7e4ba31c41d82e0724c0f2045cd07a42158f))
* scaled ledwall keeps its scale while the shown race has no result yet ([#199](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/199)) ([ccc9c74](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/ccc9c74cb4690a721aa8f28465d6696cb8283928))
* **scoreboard:** create the gate-marks observer once per row ([#244](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/244)) ([0a664e7](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/0a664e72a7150ca3917ed9c7972fc7fb72306b78))
* **scoreboard:** size the bib and time columns for three digits ([#237](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/237)) ([fd8c4c1](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/fd8c4c1fadae83c7500e368e4007449fa9a7db2e))
* stop the endless reload on an image address with a trailing blank ([#252](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/252)) ([8caf250](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/8caf250d8c7098749c5dd96cd6d4b8460b4f29c8))
* the on-course row hides the gate marks when they do not fit ([#243](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/243)) ([2bd8daa](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/2bd8daadc73c9eef9151ae68a43860dbf21a8156)), refs [#242](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/242)
* the unattended board no longer waits for a person ([#208](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/208) [#209](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/209) [#211](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/211)) ([#214](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/214)) ([d138733](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/d1387331f92e888043231e84a27b70457c0e5f2e))
* unusable frame or hydration body repeats the handshake; contract 0.6.0 ([#218](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/218)) ([6ba879a](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/6ba879a5db385ad55316d38f4739bf8daabf6e73))


### Performance Improvements

* **layout:** one layout computation for the whole board ([#220](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/220)) ([aaf5b10](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/aaf5b10b225111f3a45cd7eb44053ca45b685a65))


### Documentation

* compatibility of the first release on the new line ([#245](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/245)) ([e1c9aed](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/e1c9aed2f66a302b7416f9b24ccc3b2b6c4dfdfd))
* install from the release zip, rewrite the references against the code ([#247](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/247)) ([a50124a](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/a50124a654659d45af56652436bda949e2e87e20))

## [3.5.4](https://github.com/OpenCanoeTiming/c123-scoreboard/compare/v3.5.3...v3.5.4) (2026-09-24)


### Bug Fixes

* fetch relative recording paths in ReplayProvider ([#133](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/133)) ([e211616](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/e211616671028477cbc0162cb5cf4f0eacd7fb57)), closes [#132](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/132)

## [3.5.3](https://github.com/OpenCanoeTiming/c123-scoreboard/compare/v3.5.2...v3.5.3) (2026-09-20)


### Bug Fixes

* scroll only the results list when highlighting a finished competitor ([#129](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/129)) ([808aa44](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/808aa4405192d0d4b105d71bb1c17089092301ff)), closes [#128](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/128)

## [3.5.2](https://github.com/OpenCanoeTiming/c123-scoreboard/compare/v3.5.1...v3.5.2) (2026-06-07)


### Bug Fixes

* align react and react-dom to 19.2.7 (error [#527](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/527)) ([#91](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/91)) ([eca99ef](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/eca99efe5e93c1b4380a27fb4b62bce84a8af47f))

## [3.5.1](https://github.com/OpenCanoeTiming/c123-scoreboard/compare/v3.5.0...v3.5.1) (2026-06-07)


### Continuous Integration

* attach built dist bundle as asset to GitHub releases ([#88](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/88)) ([ada76d4](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/ada76d49b43cd0903a1cf567583b2e28232c155e)), closes [#87](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/87)

## [3.5.0](https://github.com/OpenCanoeTiming/c123-scoreboard/compare/v3.4.2...v3.5.0) (2026-04-29)


### Features

* allow to pre-select and fix category by URL parameter ([#49](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/49)) ([94a3578](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/94a357874a74057488afc6c8c859402d8d2ed236))

## [3.4.2](https://github.com/OpenCanoeTiming/c123-scoreboard/compare/v3.4.1...v3.4.2) (2026-04-29)


### Bug Fixes

* reset lastTopShownAt after scrollToTop in highlight-end ([#56](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/56)) ([ddd67fe](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/ddd67fe46d29fdb10fa33a50eed468c732b92a6c)), closes [#55](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/55)

## [3.4.1](https://github.com/OpenCanoeTiming/c123-scoreboard/compare/v3.4.0...v3.4.1) (2026-04-22)


### Bug Fixes

* pin finisher to CurrentCompetitor for 8s (interval racing) ([#58](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/58)) ([423147c](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/423147ce986857b7c6f5319955c38a2b6721ceaa)), closes [#57](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/57)

## [3.4.0](https://github.com/OpenCanoeTiming/c123-scoreboard/compare/v3.3.1...v3.4.0) (2026-04-21)


### Features

* add browse scroll after highlight on ledwall ([#53](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/53)) ([bc00a73](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/bc00a73303b652eec89717b7aa27b54c9af4c0cd))

## [3.3.1](https://github.com/OpenCanoeTiming/c123-scoreboard/compare/v3.3.0...v3.3.1) (2026-04-21)


### Bug Fixes

* remove stale competitors to unblock category switching ([#51](https://github.com/OpenCanoeTiming/c123-scoreboard/issues/51)) ([5e5f2c8](https://github.com/OpenCanoeTiming/c123-scoreboard/commit/5e5f2c83baff6fca5ef61d90372b2706c587a9ea))
