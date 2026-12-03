# Validation boundary

The browser's public dataset is an attribution-preserving projection of measured upstream
runs, not a simulator. Re-ingestion verifies the source digest, checks 122 unique language
runs and pairs each run's actual 900 scores with its original total of device-0 joules. Strict
and lenient scoring never change the meter numerator. An undefined denominator is shown as
unavailable, never as 0 J/correct.

Lunri's local simulated inference is a deterministic test double, not a calibrated model
or a predictor of physical energy. Reports from that path cannot be used for a measured claim.
Missing, partial, reset or simulated traces are excluded from measured comparisons.
The report viewer checks equal ordered IDs, unique IDs, internally consistent correct counts
and a shared measurement boundary before stating that measured arms are comparable.

Intervals are Wilson 95% intervals for observed accuracy. They are not uncertainty intervals
for energy or tests of model superiority. A local savings claim still requires actual
hardware measurements and a predeclared quality target.
