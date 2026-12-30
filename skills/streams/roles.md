# Roles and independence

Assign responsibility by capability and permission. Address a handoff to a role. Keep the current assignee, client and model family in the task record. Check availability, limits and data access before assigning work. Use the project's actual policy for reviewer eligibility, protected changes, budgets and release rights.

| Responsibility | Selection check                                                                           |
| -------------- | ----------------------------------------------------------------------------------------- |
| Lead           | Can inspect current work, resolve scope and verify delivery against the original request. |
| Worker         | Can complete and test the assigned change with only the permitted inputs.                 |
| Reviewer       | Can inspect the exact change, reproduce the relevant behavior and judge it independently. |
| Coordinator    | Can resolve competing assignments and schedule work within available capacity.            |
| Release        | Has explicit authority to merge, publish or deploy to the intended target.                |

The lead can implement a change and can coordinate a single stream. Nobody may review or accept their own work. Check all contributors, including anyone who edited a proposed fix. For agent reviews, verify the actual model family differs from every authoring family. A different session or client does not establish independence.

If a reviewer contributes a fix, record them as an author and obtain fresh independent review. If a worker becomes unavailable, preserve the partial result and confirm the previous assignment has stopped before reassigning the work. Give the replacement the remaining scope, latest version and relevant restrictions.

When no eligible reviewer or authorized operator is available, record the missing role and what would unblock it. Continue safe, unrelated work. Never lower the review requirement, expand access or incur new costs just to keep the queue moving.
