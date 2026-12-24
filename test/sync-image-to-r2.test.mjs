import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
    DEFAULT_IMAGE,
    resolveImageSyncTarget,
    r2ChecksumKey,
    r2ImageKeyBase,
    r2TarGzKey,
} from '../.github/scripts/sync-image-to-r2.mjs';

describe('r2ImageKeyBase', () => {
    it('uses containers path without prefix', () => {
        assert.equal(r2ImageKeyBase(''), 'containers/install_fund_name');
    });

    it('joins org prefix', () => {
        assert.equal(r2ImageKeyBase('artifacts'), 'artifacts/containers/install_fund_name');
    });
});

describe('r2TarGzKey', () => {
    it('names latest artifact', () => {
        assert.equal(
            r2TarGzKey('containers/install_fund_name', 'latest'),
            'containers/install_fund_name/install_fund_name-latest.tar.gz',
        );
    });

    it('names sha artifact', () => {
        const sha = 'a'.repeat(40);
        assert.equal(
            r2TarGzKey('containers/install_fund_name', `sha-${sha}`),
            `containers/install_fund_name/install_fund_name-sha-${sha}.tar.gz`,
        );
    });
});

describe('r2ChecksumKey', () => {
    it('appends .sha256', () => {
        assert.equal(r2ChecksumKey('path/foo.tar.gz'), 'path/foo.tar.gz.sha256');
    });
});

describe('resolveImageSyncTarget', () => {
    it('workflow_dispatch syncs latest only by default', () => {
        assert.deepEqual(resolveImageSyncTarget({ eventName: 'workflow_dispatch' }), {
            skip: false,
            image: DEFAULT_IMAGE,
            tags: ['latest'],
            reason: '',
        });
    });

    it('workflow_dispatch with sha adds sha tag', () => {
        const sha = 'b'.repeat(40);
        assert.deepEqual(
            resolveImageSyncTarget({ eventName: 'workflow_dispatch', inputCommitSha: sha }),
            {
                skip: false,
                image: DEFAULT_IMAGE,
                tags: ['latest', `sha-${sha}`],
                reason: '',
            },
        );
    });

    it('workflow_run on success syncs latest and sha tag', () => {
        const sha = 'c'.repeat(40);
        assert.deepEqual(
            resolveImageSyncTarget({
                eventName: 'workflow_run',
                workflowConclusion: 'success',
                headSha: sha,
            }),
            {
                skip: false,
                image: DEFAULT_IMAGE,
                tags: ['latest', `sha-${sha}`],
                reason: '',
            },
        );
    });

    it('skips failed workflow_run', () => {
        const target = resolveImageSyncTarget({
            eventName: 'workflow_run',
            workflowConclusion: 'failure',
            headSha: 'd'.repeat(40),
        });
        assert.equal(target.skip, true);
        assert.deepEqual(target.tags, []);
    });
});