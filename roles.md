# Roles and models

Tiers: **strong** — reasons and decides; **mid-tier** — writes code from a finished plan; **low-cost** — searches, cross-checks and writes code for the simpler topics; **another vendor** — a model from a maker other than the author's.

| Role                                          | Which model                                                             | If the limit runs out                                        |
| --------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------ |
| Dispatcher                                    | strong                                                                  | mid-tier; put off new ideas                                  |
| Mechanic                                      | strong                                                                  | wait                                                         |
| Lead session                                  | strong                                                                  | mid-tier, only for work already started from a finished plan |
| Worker: code and tests for important topics   | strong and mid-tier together                                            | mid-tier from another vendor                                 |
| Worker: code and tests for other topics       | low-cost, accepted by a strong or mid-tier                              | mid-tier                                                     |
| Worker: search, cross-checks, repetitive work | low-cost                                                                | mid-tier                                                     |
| Acceptance                                    | strong or mid-tier, not the author                                      | mid-tier in a fresh session                                  |
| Review                                        | another vendor plus another strong model, not the author: both required | a third vendor; none at all — wait                           |
| Watchdog                                      | no model                                                                | the walk by hand                                             |

Replacement rules:

- The dispatcher picks the replacement; without one, the lead session. Record it in the stream file.
- A reviewer from another vendor can't be replaced by a model from the same vendor: one such review doesn't allow a merge.
- Don't give security, access or deletion to a low-cost model.
- Personal and private data — only to models the owner has allowed.
- Someone a tier above checks a low-cost model's code by running it. Two failures in a row — take the task back.
- Free and already-paid first. Don't switch to pay-as-you-go spend without the owner's consent.
