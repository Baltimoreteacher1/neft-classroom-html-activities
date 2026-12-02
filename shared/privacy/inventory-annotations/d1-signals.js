// D1 annotations. Anonymous activity counts (migration 0024). Counters only: an activity id, an event name, a progress
// bucket and a UTC date. No column can name a person, a device, a class or a moment.
// Format and rules: shared/privacy/inventory.mjs. Each column of each table must be named exactly once;
// tools/privacy-inventory.mjs --check fails on a column with no annotation and on one that no longer exists.

// @data field=activity_signal.{activity_id,event,step,day,n} store=d1 purpose="Anonymous count of how an activity was used: id from the generated allow-list, event (start, step, hint, complete, quit), progress bucket 0-9, UTC day, running total. No person, device, class or time of day." retention="day rows older than 90 days are added to activity_signal_week and deleted (rollupSignals)" delete="none needed: aggregate, no person"
// @data field=activity_signal_week.{activity_id,event,step,week,n} store=d1 purpose="The same counts rolled up by week (Monday, UTC) once a day row is older than 90 days." retention="kept: weekly totals hold no person" delete="none needed: aggregate, no person"

export {};
