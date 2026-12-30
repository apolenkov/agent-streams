# Review receipt: <task>

Scope: <what was checked>
Base: <full SHA>
Tree: <full SHA>
Not checked: <what and why>
Models: author <model, vendor> · reviewer <model, vendor>, not the author
Ran: <commands and result>

## Findings

| Points | Where       | Defect        | Proof             |
| ------ | ----------- | ------------- | ----------------- |
| -<N>   | <file:line> | <what breaks> | <output or steps> |

Points come off only for real defects.

A receipt applies only to the recorded base, head and tree; never reuse it after a rebase, amendment or new commit.

Verdict: <PASS | FIX> <points> out of 1000 on <full SHA>
