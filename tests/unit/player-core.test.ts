import { describe, expect, it, vi } from 'vitest';
import type { UnifiedTrack } from '@linnmusic/shared';
import { PlayerEngine } from '@linnmusic/player-core';

function track(id: string, durationMs = 180_000): UnifiedTrack {
  return {
    id,
    title: `Track ${id}`,
    artists: ['Artist'],
    durationMs,
    platform: 'local',
    platformTrackId: `/music/${id}.mp3`,
    availability: 'playable',
  };
}

const queue = () => [track('a'), track('b'), track('c')];

describe('PlayerEngine queue', () => {
  it('enqueues, inserts next, moves and removes while tracking current', () => {
    const engine = new PlayerEngine();
    engine.setQueue(queue(), 0, true);
    expect(engine.getState().currentTrack?.id).toBe('a');

    engine.insertNext(track('x'));
    expect(engine.getQueue().map((t) => t.id)).toEqual(['a', 'x', 'b', 'c']);

    expect(engine.move(3, 1)).toBe(true);
    expect(engine.getQueue().map((t) => t.id)).toEqual(['a', 'c', 'x', 'b']);
    expect(engine.getCurrentIndex()).toBe(0);

    expect(engine.removeAt(0)?.id).toBe('a');
    expect(engine.getCurrentTrack()?.id).toBe('c');
    expect(engine.getState().status).toBe('paused');

    engine.clearQueue();
    expect(engine.getState()).toMatchObject({ status: 'idle', queueLength: 0, currentTrack: null });
  });

  it('play(track) enqueues unknown tracks and reuses queued ones', () => {
    const engine = new PlayerEngine();
    expect(engine.play(track('a'))).toBe(true);
    expect(engine.play(track('a'))).toBe(true);
    expect(engine.getQueue()).toHaveLength(1);
    expect(engine.getState().status).toBe('playing');
  });
});

describe('PlayerEngine transport', () => {
  it('pause/resume/stop/seek/volume/mute clamp correctly', () => {
    const engine = new PlayerEngine();
    engine.setQueue(queue(), 1, true);
    engine.pause();
    expect(engine.getState().status).toBe('paused');
    engine.resume();
    expect(engine.getState().status).toBe('playing');
    expect(engine.seek(999_999)).toBe(180_000);
    expect(engine.seek(-5)).toBe(0);
    expect(engine.setVolume(2)).toBe(1);
    expect(engine.setVolume(-1)).toBe(0);
    engine.setVolume(0.5);
    expect(engine.toggleMuted()).toBe(true);
    expect(engine.getState().muted).toBe(true);
    engine.stop();
    expect(engine.getState()).toMatchObject({ status: 'idle', positionMs: 0 });
  });

  it('next/previous walk the queue and previous restarts after 3s', () => {
    const engine = new PlayerEngine();
    engine.setQueue(queue(), 0, true);
    expect(engine.next()).toBe(true);
    expect(engine.getCurrentTrack()?.id).toBe('b');
    engine.seek(10_000);
    expect(engine.previous()).toBe(true);
    expect(engine.getCurrentTrack()?.id).toBe('b');
    expect(engine.getState().positionMs).toBe(0);
    expect(engine.previous()).toBe(true);
    expect(engine.getCurrentTrack()?.id).toBe('a');
  });

  it('repeat off stops at end on auto-advance; repeat all wraps', () => {
    const engine = new PlayerEngine();
    engine.setQueue(queue(), 2, true);
    expect(engine.handleEnded()).toBe(false);
    expect(engine.getState().status).toBe('idle');

    engine.setRepeatMode('all');
    engine.play(2);
    expect(engine.handleEnded()).toBe(true);
    expect(engine.getCurrentTrack()?.id).toBe('a');
  });

  it('repeat one restarts on auto-advance but manual next moves on', () => {
    const engine = new PlayerEngine();
    engine.setQueue(queue(), 0, true);
    engine.setRepeatMode('one');
    engine.seek(60_000);
    expect(engine.handleEnded()).toBe(true);
    expect(engine.getCurrentTrack()?.id).toBe('a');
    expect(engine.getState().positionMs).toBe(0);
    expect(engine.next()).toBe(true);
    expect(engine.getCurrentTrack()?.id).toBe('b');
    expect(engine.cycleRepeatMode()).toBe('off');
  });

  it('shuffle visits every track once per cycle and previous retraces', () => {
    const engine = new PlayerEngine({ random: () => 0 });
    engine.setQueue([track('a'), track('b'), track('c'), track('d')], 0, true);
    engine.setShuffle(true);
    const visited = [engine.getCurrentTrack()?.id];
    for (let i = 0; i < 3; i += 1) {
      expect(engine.next()).toBe(true);
      visited.push(engine.getCurrentTrack()?.id);
    }
    expect(new Set(visited).size).toBe(4);
    expect(engine.previous()).toBe(true);
    expect(engine.getCurrentTrack()?.id).toBe(visited[2]);
  });

  it('emits state, track and queue events', () => {
    const engine = new PlayerEngine();
    const listener = vi.fn();
    const off = engine.subscribe(listener);
    engine.setQueue(queue(), 0, true);
    engine.next();
    const types = listener.mock.calls.map(([e]) => (e as { type: string }).type);
    expect(types).toContain('queue-changed');
    expect(types).toContain('track-changed');
    expect(types).toContain('state-changed');
    off();
    engine.pause();
    expect(listener.mock.calls.length).toBe(types.length);
  });
});
