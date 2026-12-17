# Trip feedback and misconduct reports

FR-09 opens from trip details and the conversation flag icon. Completed driver
trips expose feedback for each counterpart. The server derives the participant
and campus; clients cannot submit an arbitrary target user ID.

Migrations `20261213000200_completed_trip_feedback.sql` and
`20261213000300_feedback_matching.sql` are applied to development. Verify with
`supabase/checks/feedback.sql` and `npm run check:feedback`. Reconcile CLI history
before `db push`.

Ratings require current, unblocked participants and a completed shared booking.
Scores are 1–5 with an optional 500-character comment, once per reviewer/booking.
Exact retries cannot create another rating; conflicting payloads/references fail.
Reporting remains available for blocked or closed trips. One report per
participant/booking, three new reports per day and a 200-report pilot cap bound
case growth. No application/direct service table access is granted. Only the
author and separately authorized campus moderation workflow can read a report.
Submitting a report does not cancel a booking or contact emergency services.

`recommend_rides_with_feedback` uses eligible completed-trip ratings within the
ten-percent rating factor: `(average - 1) / 4`, neutral 0.5 without eligible
evidence. Revoked/transferred-campus authors are excluded. Discovery contains
no comments or reviewer identities. V1 `recommend_rides` remains compatible
with installed previews. Match points describe preference fit, never safety.

The screen retains exact references for explicit uncertain-result checks/retries,
without automatic write replay. Report drafts are memory-only and visible
private content clears on background/leaving or denied reads. Stars retain
48px targets on a 320px viewport. The current APK predates these JavaScript
changes; native feedback is part of the final rebuild/acceptance task.
