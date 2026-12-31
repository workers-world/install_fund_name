# docker-smoke Aliyun PyPI timeout and empty index

## Decided
GitHub-hosted docker-smoke and GHCR builds default pip to official PyPI, with Aliyun as fallback. Local China compose builds keep Aliyun as the primary index and official PyPI as fallback.

## Tried and ruled out
Keeping Aliyun as the only index: GHA runners downloaded at ~40 kB/s, then `ReadTimeoutError` on numpy; a later master image build saw `Could not find a version that satisfies the requirement akshare (from versions: none)`.

## Watch out
Do not pin `workers-world/worker-actions` to a SHA for this class of CI red. The failing job was `docker-smoke` building this repo's Dockerfile, while worker-actions jobs were already green on `@actions/v0.2.92`.
