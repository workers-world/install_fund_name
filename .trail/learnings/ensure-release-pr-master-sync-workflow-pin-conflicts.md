# ensure-release-pr master sync workflow pin conflicts

## Decided
When ensure-release-pr fails merging master into destin with conflicts in ci.yml / sync-default-branch.yml: keep release-track pin worker-actions@actions/v0.2.79, omit undeclared DEEPSEEK_API_KEY, refresh sync-default-branch header pin comment to match.

## Tried and ruled out
Taking master's @actions/v0.2.40 pin would regress the destin bundle bump.

## Watch out
Same conflict pattern appears on both older destin (dev_00_04_00) and current (dev_00_05_00) when master still carries the old pin commit 873271a.
