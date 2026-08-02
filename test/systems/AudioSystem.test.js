import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { AudioSystem } from "../../src/systems/AudioSystem.js";
import { GameConfig } from "../../src/config/GameConfig.js";

const ALL_SOUND_TYPES = [
  "shoot",
  "explosion",
  "hit",
  "plasma_hit",
  "enemy_hurt",
  "shell_drop",
  "death",
  "footstep",
  "reload",
  "reload_end",
  "empty",
  "ambience",
  "unknown_sound_type", // hits the default: break branch
];

describe("AudioSystem", () => {
  beforeEach(() => {
    AudioSystem._instance = null;
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("getInstance() lazily constructs the instance when none exists yet", () => {
    const audio = AudioSystem.getInstance();
    expect(audio).toBeInstanceOf(AudioSystem);
    expect(AudioSystem.getInstance()).toBe(audio);
  });

  it("_createReverb() builds a convolver with a decaying noise impulse buffer", () => {
    const audio = new AudioSystem();
    const conv = audio._createReverb(0.5, 1.5);
    expect(conv.buffer).toBeDefined();
    expect(conv.buffer.getChannelData(0).length).toBeGreaterThan(0);
  });

  it("is a singleton", () => {
    const a = new AudioSystem();
    const b = new AudioSystem();
    expect(a).toBe(b);
    expect(AudioSystem.getInstance()).toBe(a);
  });

  it("initializes gain nodes and default volumes", () => {
    const audio = new AudioSystem();
    expect(audio.getVolume()).toBeCloseTo(0.3);
    expect(audio.getMusicVolume()).toBeCloseTo(GameConfig.AUDIO.MUSIC_VOLUME);
  });

  it.each(ALL_SOUND_TYPES)("playSound('%s') does not throw", (type) => {
    const audio = new AudioSystem();
    vi.spyOn(Math, "random").mockReturnValue(0.1); // hit the "extra" random branches
    expect(() => audio.playSound(type)).not.toThrow();
    vi.runAllTimers();
  });

  it.each([0.1, 0.3, 0.5, 0.65, 0.75, 0.85, 0.95])(
    "playSound('ambience') exercises the branch for random=%s",
    (roll) => {
      const audio = new AudioSystem();
      vi.spyOn(Math, "random").mockReturnValue(roll);
      expect(() => audio.playSound("ambience")).not.toThrow();
    },
  );

  it("playSound('shoot') uses a weapon-specific sequence when provided", () => {
    const audio = new AudioSystem();
    const weapon = {
      audio: {
        shoot: [{ action: "toneBurst", freq: 100 }],
      },
    };
    expect(() => audio.playSound("shoot", { weapon })).not.toThrow();
  });

  it("playSound('shoot') falls back to weapon.audio.default", () => {
    const audio = new AudioSystem();
    const weapon = {
      audio: { default: [{ action: "noiseBurst", freq: 100 }] },
    };
    expect(() => audio.playSound("shoot", { weapon })).not.toThrow();
  });

  it("_playAudioSequence ignores a non-array sequence", () => {
    const audio = new AudioSystem();
    expect(() => audio._playAudioSequence(null)).not.toThrow();
    expect(() => audio._playAudioSequence(undefined)).not.toThrow();
  });

  it("_playAudioSequence ignores unrecognized action names", () => {
    const audio = new AudioSystem();
    expect(() =>
      audio._playAudioSequence([{ action: "not-real" }]),
    ).not.toThrow();
    vi.runAllTimers();
  });

  it("setVolume()/getVolume() clamp to [0,1]", () => {
    const audio = new AudioSystem();
    audio.setVolume(2);
    expect(audio.getVolume()).toBe(1);
    audio.setVolume(-1);
    expect(audio.getVolume()).toBe(0);
    audio.setVolume(0.5);
    expect(audio.getVolume()).toBe(0.5);
  });

  it("setMusicVolume()/getMusicVolume() clamp to [0,1]", () => {
    const audio = new AudioSystem();
    audio.setMusicVolume(5);
    expect(audio.getMusicVolume()).toBe(1);
  });

  it("mute()/unmute() restore the previous volume", () => {
    const audio = new AudioSystem();
    audio.setVolume(0.7);
    audio.setMusicVolume(0.6);
    audio.mute();
    expect(audio.getVolume()).toBe(0);
    audio.unmute();
    expect(audio.getVolume()).toBeCloseTo(0.7);
    expect(audio.getMusicVolume()).toBeCloseTo(0.6);
  });

  it("unmute() without a prior mute() falls back to defaults", () => {
    const audio = new AudioSystem();
    audio.unmute();
    expect(audio.getVolume()).toBeCloseTo(0.3);
    expect(audio.getMusicVolume()).toBeCloseTo(GameConfig.AUDIO.MUSIC_VOLUME);
  });

  it("resume() resumes a suspended audio context", () => {
    const audio = new AudioSystem();
    audio.audioContext.state = "suspended";
    const resumeSpy = vi.spyOn(audio.audioContext, "resume");
    audio.resume();
    expect(resumeSpy).toHaveBeenCalled();
  });

  it("resume() is a no-op when already running", () => {
    const audio = new AudioSystem();
    const resumeSpy = vi.spyOn(audio.audioContext, "resume");
    audio.resume();
    expect(resumeSpy).not.toHaveBeenCalled();
  });

  describe("ambience", () => {
    it("startAmbience() schedules playSound calls on an interval", () => {
      const audio = new AudioSystem();
      vi.spyOn(Math, "random").mockReturnValue(0); // always below the 0.3 gate
      const playSpy = vi.spyOn(audio, "playSound");
      audio.startAmbience(100);
      vi.advanceTimersByTime(350);
      expect(playSpy).toHaveBeenCalledWith("ambience");
    });

    it("startAmbience() replaces any previous interval", () => {
      const audio = new AudioSystem();
      audio.startAmbience(100);
      const firstInterval = audio.ambienceInterval;
      audio.startAmbience(200);
      expect(audio.ambienceInterval).not.toBe(firstInterval);
    });

    it("stopAmbience() clears the interval", () => {
      const audio = new AudioSystem();
      audio.startAmbience(100);
      audio.stopAmbience();
      expect(audio.ambienceInterval).toBeNull();
    });

    it("stopAmbience() is a no-op when nothing is running", () => {
      const audio = new AudioSystem();
      expect(() => audio.stopAmbience()).not.toThrow();
    });
  });

  describe("music", () => {
    it("startMusic() begins the procedural loop and schedules the next cycle", () => {
      const audio = new AudioSystem();
      audio.startMusic();
      expect(audio.isMusicPlaying).toBe(true);
      expect(audio.musicNodes.length).toBeGreaterThan(0);
    });

    it("startMusic() is idempotent while already playing", () => {
      const audio = new AudioSystem();
      audio.startMusic();
      const nodeCount = audio.musicNodes.length;
      audio.startMusic();
      expect(audio.musicNodes.length).toBe(nodeCount);
    });

    it("stopMusic() halts playback and clears music nodes", () => {
      const audio = new AudioSystem();
      audio.startMusic();
      audio.stopMusic();
      expect(audio.isMusicPlaying).toBe(false);
      expect(audio.musicNodes).toEqual([]);
    });

    it("music loop cleans up oscillator nodes onended", () => {
      const audio = new AudioSystem();
      audio.startMusic();
      // Stopping every oscillator fires onended, which removes it from musicNodes.
      const nodes = [...audio.musicNodes];
      nodes.forEach(({ osc }) => osc.stop());
      expect(audio.musicNodes.length).toBe(0);
    });

    it("stopMusic() tolerates nodes that are already stopped", () => {
      const audio = new AudioSystem();
      audio.startMusic();
      audio.musicNodes.forEach(({ osc }) => {
        osc.stop = () => {
          throw new Error("already stopped");
        };
      });
      expect(() => audio.stopMusic()).not.toThrow();
    });

    it("a loop iteration already scheduled before stopMusic() is a no-op when it fires", () => {
      const audio = new AudioSystem();
      audio.startMusic();
      audio.stopMusic();
      // The next _playMusicLoop() was scheduled 8s out before stopMusic() ran;
      // letting it fire should hit the early "not playing" return, not restart.
      expect(() => vi.advanceTimersByTime(8000)).not.toThrow();
      expect(audio.isMusicPlaying).toBe(false);
      expect(audio.musicNodes).toEqual([]);
    });
  });
});
