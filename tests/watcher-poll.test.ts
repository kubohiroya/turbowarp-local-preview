import {EventEmitter} from 'node:events';
import {mkdtemp, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {afterEach, describe, expect, it, vi} from 'vitest';

// fs.watch here never reports anything, as when macOS FSEvents drops a change on a busy machine.
vi.mock('node:fs', async (importOriginal) => ({
  ...await importOriginal<typeof import('node:fs')>(),
  watch: () => Object.assign(new EventEmitter(), {close: () => undefined})
}));

const {createStableSourceWatcher} = await import('../src/watcher.js');
type StableSourceWatcher = ReturnType<typeof createStableSourceWatcher>;

const watchers: StableSourceWatcher[] = [];

afterEach(async () => {
  await Promise.all(watchers.splice(0).map((watcher) => watcher.close()));
});

describe('createStableSourceWatcher without fs.watch events', () => {
  it('notices a change by polling the file', async () => {
    const projectRoot = await mkdtemp(join(tmpdir(), 'tlp-watcher-poll-'));
    const absolutePath = join(projectRoot, 'source.txt');
    await writeFile(absolutePath, 'initial');

    const publications: string[] = [];
    const watcher = createStableSourceWatcher({
      projectRoot,
      sourcePath: 'source.txt',
      quietWindowMs: 10,
      pollIntervalMs: 20,
      onPublication: (publication) => {
        publications.push(publication.parsed);
      }
    });
    watchers.push(watcher);

    watcher.start();
    await vi.waitFor(() => expect(publications).toEqual(['initial']), {timeout: 15_000});
    await writeFile(absolutePath, 'changed');
    await vi.waitFor(() => expect(publications).toEqual(['initial', 'changed']), {timeout: 15_000});
  }, 40_000);

  it('does not poll when pollIntervalMs is 0', async () => {
    const projectRoot = await mkdtemp(join(tmpdir(), 'tlp-watcher-poll-'));
    const absolutePath = join(projectRoot, 'source.txt');
    await writeFile(absolutePath, 'initial');

    const publications: string[] = [];
    const watcher = createStableSourceWatcher({
      projectRoot,
      sourcePath: 'source.txt',
      quietWindowMs: 10,
      pollIntervalMs: 0,
      onPublication: (publication) => {
        publications.push(publication.parsed);
      }
    });
    watchers.push(watcher);

    watcher.start();
    await vi.waitFor(() => expect(publications).toEqual(['initial']), {timeout: 15_000});
    await writeFile(absolutePath, 'changed');
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(publications).toEqual(['initial']);
  }, 40_000);
});
