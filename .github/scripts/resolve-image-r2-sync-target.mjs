#!/usr/bin/env node
/**
 * workflow 入口：解析要同步的 GHCR 镜像 tag，写入 GITHUB_OUTPUT。
 * 规则在 sync-image-to-r2.mjs。
 */
import { appendFileSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { DEFAULT_IMAGE, resolveImageSyncTarget } from './sync-image-to-r2.mjs';

function fail(message) {
    console.error(`::error::${message}`);
    process.exit(1);
}

/**
 * @param {string} key
 * @param {string} value
 */
function writeOutput(key, value) {
    const output = process.env.GITHUB_OUTPUT;
    if (!output) {
        fail('GITHUB_OUTPUT is not set');
    }
    if (value.includes('\n')) {
        fail(`output ${key} contains a newline`);
    }
    appendFileSync(output, `${key}=${value}\n`);
}

async function main() {
    const eventName = process.env.EVENT_NAME ?? '';
    const target = resolveImageSyncTarget({
        eventName,
        workflowConclusion: process.env.WORKFLOW_RUN_CONCLUSION,
        headSha: process.env.WORKFLOW_RUN_HEAD_SHA,
        inputCommitSha: process.env.INPUT_COMMIT_SHA,
    });

    if (target.skip) {
        console.log(`Skip sync: ${target.reason}`);
    } else {
        console.log(`Sync ${target.image} tags: ${target.tags.join(', ')}`);
    }

    writeOutput('skip', target.skip ? 'true' : 'false');
    writeOutput('image', target.image || DEFAULT_IMAGE);
    writeOutput('tags', target.tags.join(','));
}

function invokedDirectly() {
    const entry = process.argv[1];
    if (!entry) {
        return false;
    }
    try {
        return import.meta.url === pathToFileURL(realpathSync(entry)).href;
    } catch {
        return false;
    }
}

if (invokedDirectly()) {
    main().catch((err) => {
        fail(err instanceof Error ? err.message : String(err));
    });
}