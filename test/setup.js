// Global test environment shims for browser APIs jsdom does not implement.

class FakeAudioParam {
  constructor(value = 0) {
    this.value = value;
  }
  setValueAtTime(v) {
    this.value = v;
    return this;
  }
  linearRampToValueAtTime(v) {
    this.value = v;
    return this;
  }
  exponentialRampToValueAtTime(v) {
    this.value = v;
    return this;
  }
  setTargetAtTime(v) {
    this.value = v;
    return this;
  }
  cancelScheduledValues() {
    return this;
  }
}

class FakeAudioNode {
  connect(dest) {
    return dest;
  }
  disconnect() {}
}

class FakeGainNode extends FakeAudioNode {
  constructor() {
    super();
    this.gain = new FakeAudioParam(1);
  }
}

class FakeBiquadFilterNode extends FakeAudioNode {
  constructor() {
    super();
    this.type = "lowpass";
    this.frequency = new FakeAudioParam(350);
    this.Q = new FakeAudioParam(1);
  }
}

class FakeOscillatorNode extends FakeAudioNode {
  constructor() {
    super();
    this.type = "sine";
    this.frequency = new FakeAudioParam(440);
    this.onended = null;
  }
  start() {}
  stop() {
    if (this.onended) {
      this.onended();
    }
  }
}

class FakeBufferSourceNode extends FakeAudioNode {
  constructor() {
    super();
    this.buffer = null;
  }
  start() {}
  stop() {}
}

class FakeConvolverNode extends FakeAudioNode {
  constructor() {
    super();
    this.buffer = null;
  }
}

class FakeAudioBuffer {
  constructor(channels, length, sampleRate) {
    this._data = Array.from(
      { length: channels },
      () => new Float32Array(length),
    );
    this.length = length;
    this.sampleRate = sampleRate;
  }
  getChannelData(channel) {
    return this._data[channel];
  }
}

export class FakeAudioContext {
  constructor() {
    this.destination = new FakeAudioNode();
    this.currentTime = 0;
    this.sampleRate = 44100;
    this.state = "running";
  }
  createGain() {
    return new FakeGainNode();
  }
  createBiquadFilter() {
    return new FakeBiquadFilterNode();
  }
  createOscillator() {
    return new FakeOscillatorNode();
  }
  createBufferSource() {
    return new FakeBufferSourceNode();
  }
  createBuffer(channels, length, sampleRate) {
    return new FakeAudioBuffer(channels, length, sampleRate);
  }
  createConvolver() {
    return new FakeConvolverNode();
  }
  resume() {
    this.state = "running";
  }
}

if (typeof window !== "undefined") {
  window.AudioContext = FakeAudioContext;

  if (!window.URL.createObjectURL) {
    window.URL.createObjectURL = () => "blob:mock";
  }
  if (!window.URL.revokeObjectURL) {
    window.URL.revokeObjectURL = () => {};
  }
}
