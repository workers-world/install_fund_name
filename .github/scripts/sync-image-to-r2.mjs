#!/usr/bin/env node
/**
 * 从 GHCR pull 镜像 → docker save → gzip → 上传 R2（含 .sha256 与 manifest.json）。
 * 对齐 workers-world/framework_sdk_cli 的独立 R2 sync；对象键前缀复用 WW_ARTIFACTS_R2_*。
 *
 * 环境变量（必填）：
 *   IMAGE                 如 ghcr.io/workers-world/install_fund_name
 *   IMAGE_TAGS            逗号分隔 GHCR tag，如 latest,sha-abc...
 *   R2_ACCOUNT_ID
 *   R2_ACCESS_KEY_ID
 *   R2_SECRET_ACCESS_KEY
 *   R2_BUCKET
 * 可选：
 *   R2_KEY_PREFIX         对象键前缀（无尾斜杠）
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createReadStream, readFileSync, realpathSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const DEFAULT_IMAGE = 'ghcr.io/workers-world/install_fund_name';
const CONTAINER_R2_SUBPATH = 'containers/install_fund_name';

/**
 * @param {string | undefined} keyPrefix
 * @returns {string}
 */
export function r2ImageKeyBase(keyPrefix) {
    const prefix = (keyPrefix ?? '').trim().replace(/\/+$/, '');
    if (!prefix) {
        return CONTAINER_R2_SUBPATH;
    }
    return `${prefix}/${CONTAINER_R2_SUBPATH}`;
}

/**
 * @param {string} keyBase
 * @param {string} tagLabel  latest 或 sha-<full>
 */
export function r2TarGzKey(keyBase, tagLabel) {
    const safe = tagLabel.replace(/[^\w.-]+/g, '-');
    return `${keyBase}/install_fund_name-${safe}.tar.gz`;
}

/**
 * @param {string} tarGzKey
 */
export function r2ChecksumKey(tarGzKey) {
    return `${tarGzKey}.sha256`;
}

/**
 * @param {{ eventName: string, workflowConclusion?: string, headSha?: string, inputCommitSha?: string }} input
 * @returns {{ skip: boolean, image: string, tags: string[], reason: string }}
 */
export function resolveImageSyncTarget(input) {
    const eventName = input.eventName;
    const image = DEFAULT_IMAGE;
    if (eventName === 'workflow_dispatch') {
        const tags = ['latest'];
        const sha = (input.inputCommitSha ?? '').trim();
        if (sha) {
            tags.push(`sha-${sha}`);
        }
        return { skip: false, image, tags, reason: '' };
    }
    if (eventName === 'workflow_run') {
        if ((input.workflowConclusion ?? '') !== 'success') {
            return {
                skip: true,
                image,
                tags: [],
                reason: 'Build and Push Image workflow_run did not succeed',
            };
        }
        const sha = (input.headSha ?? '').trim();
        if (!sha) {
            throw new Error('workflow_run is missing head sha');
        }
        return { skip: false, image, tags: ['latest', `sha-${sha}`], reason: '' };
    }
    throw new Error(`unexpected event ${eventName || '(empty)'}`);
}

function req(name) {
    const v = process.env[name]?.trim();
    if (!v) {
        console.error(`::error::missing env ${name}`);
        process.exit(1);
    }
    return v;
}

function run(cmd, args, opts = {}) {
    const r = spawnSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts });
    if (r.status !== 0) {
        const detail = (r.stderr || r.stdout || '').trim();
        console.error(`::error::${cmd} ${args.join(' ')} failed: ${detail}`);
        process.exit(1);
    }
    return r.stdout?.trim() ?? '';
}

function sha256File(path) {
    const hash = createHash('sha256');
    return new Promise((resolve, reject) => {
        createReadStream(path)
            .on('data', (chunk) => hash.update(chunk))
            .on('end', () => resolve(hash.digest('hex')))
            .on('error', reject);
    });
}

async function saveImageTag(image, tag, workDir) {
    const ref = `${image}:${tag}`;
    console.log(`Pulling ${ref}`);
    run('docker', ['pull', ref]);
    const tarPath = join(workDir, `image-${tag.replace(/[^\w.-]+/g, '_')}.tar`);
    run('docker', ['save', '-o', tarPath, ref]);
    run('gzip', ['-nf', tarPath]);
    const gzPath = `${tarPath}.gz`;
    try {
        unlinkSync(tarPath);
    } catch {
        /* ignore */
    }
    const digestLine = run('docker', ['inspect', '--format', '{{index .RepoDigests 0}}', ref]);
    return { gzPath, digest: digestLine };
}

async function main() {
    const image = req('IMAGE');
    const tags = req('IMAGE_TAGS')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
    if (tags.length === 0) {
        console.error('::error::IMAGE_TAGS is empty');
        process.exit(1);
    }

    const accountId = req('R2_ACCOUNT_ID');
    const accessKey = req('R2_ACCESS_KEY_ID');
    const secretKey = req('R2_SECRET_ACCESS_KEY');
    const bucket = req('R2_BUCKET');
    const keyPrefix = process.env.R2_KEY_PREFIX?.trim() ?? '';
    const keyBase = r2ImageKeyBase(keyPrefix);

    let S3Client;
    let PutObjectCommand;
    let GetObjectCommand;
    try {
        ({ S3Client, PutObjectCommand, GetObjectCommand } = await import('@aws-sdk/client-s3'));
    } catch (err) {
        const detail = err instanceof Error ? err.message : String(err);
        console.error(
            `::error::cannot load @aws-sdk/client-s3 (${detail}). ` +
                'Run npm install --prefix .github/scripts first.',
        );
        process.exit(1);
    }

    const client = new S3Client({
        region: 'auto',
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        credentials: { accessKeyId: accessKey, secretAccessKey: secretKey },
    });

    const workDir = join(tmpdir(), `ifn-image-sync-${process.pid}`);
    run('mkdir', ['-p', workDir]);

    /** @type {Record<string, { objectKey: string, sha256: string, digest?: string }>} */
    const manifestTags = {};

    for (const tag of tags) {
        const label = tag;
        const { gzPath, digest } = await saveImageTag(image, tag, workDir);
        const checksum = await sha256File(gzPath);
        const objectKey = r2TarGzKey(keyBase, label);
        const body = readFileSync(gzPath);
        await client.send(
            new PutObjectCommand({
                Bucket: bucket,
                Key: objectKey,
                Body: body,
                ContentType: 'application/gzip',
            }),
        );
        console.log(`Uploaded s3://${bucket}/${objectKey} (${body.length} bytes, sha256=${checksum})`);

        const checksumKey = r2ChecksumKey(objectKey);
        const checksumBody = `${checksum}  install_fund_name-${label.replace(/[^\w.-]+/g, '-')}.tar.gz\n`;
        await client.send(
            new PutObjectCommand({
                Bucket: bucket,
                Key: checksumKey,
                Body: checksumBody,
                ContentType: 'text/plain',
            }),
        );
        console.log(`Uploaded s3://${bucket}/${checksumKey}`);

        manifestTags[label] = { objectKey, sha256: checksum, digest: digest || undefined };
        try {
            unlinkSync(gzPath);
        } catch {
            /* ignore */
        }
    }

    const manifestKey = `${keyBase}/manifest.json`;
    /** @type {{ image: string, tags: Record<string, unknown>, updatedAt?: string }} */
    let manifest = { image, tags: {} };
    try {
        const got = await client.send(new GetObjectCommand({ Bucket: bucket, Key: manifestKey }));
        const text = await got.Body?.transformToString();
        if (text) {
            manifest = JSON.parse(text);
            if (!manifest.tags || typeof manifest.tags !== 'object') {
                manifest.tags = {};
            }
        }
    } catch {
        /* new manifest */
    }
    manifest.image = image;
    Object.assign(manifest.tags, manifestTags);
    manifest.updatedAt = new Date().toISOString();
    await client.send(
        new PutObjectCommand({
            Bucket: bucket,
            Key: manifestKey,
            Body: JSON.stringify(manifest, null, 2),
            ContentType: 'application/json',
        }),
    );
    console.log(`Updated manifest ${manifestKey}`);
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
    main().catch((e) => {
        console.error(`::error::${e instanceof Error ? e.message : String(e)}`);
        process.exit(1);
    });
}