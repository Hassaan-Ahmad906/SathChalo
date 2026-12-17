# Ride discovery filters

FR-04 hard filters are separate from optional ranking preferences. The compact
filter icon expands starting area, Pakistan departure window, available seats,
maximum price per seat, minimum eligible completed-trip rating and public
pickup distance. Choices survive Change search; Clear filters restores defaults.
The available-seat filter does not reserve multiple seats: bookings remain one
student/seat, and the transactional acceptance checks capacity again.

`20261213000500_hard_ride_filters.sql` is applied to development. The new
`search_filtered_rides` RPC filters the whole authorized candidate set before
ranking and limiting results, including candidates beyond fifty earlier rides.
Existing installed clients keep their previous RPC contracts. Anonymous and
service-role impersonation are denied; only authenticated current students may
search within their eligible campus. Metadata check: `supabase/checks/ride-filters.sql`.

Price includes free rides. Rating thresholds exclude drivers without eligible
completed-trip feedback; the neutral new-driver ranking value is not a rating.
Distance requires a selected public pin, uses unrounded straight-line distance
to a pinned meeting point, and excludes rides without coordinates. This does
not use GPS, private addresses, road routing or another paid API.

A failed filtered search never falls back to unfiltered rides. Five SQL and two
actual-client checks, twenty ride browser scenarios and static checks pass.
See TEST_REPORT.md. Final native interaction is part of APK acceptance.
