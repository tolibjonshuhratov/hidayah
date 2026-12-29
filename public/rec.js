/* Mikrofon ovozini 16 kHz ga tushirib beradi. */
registerProcessor('rec', class extends AudioWorkletProcessor {
  constructor() { super(); this.k = sampleRate / 16000; this.i = 0; this.s = 0; this.n = 0; this.o = []; }
  process([inp]) {
    if (inp[0]) for (const v of inp[0]) { this.s += v; this.n++; if (++this.i >= this.k) { this.i -= this.k; this.o.push(this.s / this.n); this.s = this.n = 0; } }
    if (this.o.length >= 1600) { this.port.postMessage(Float32Array.from(this.o)); this.o = []; } return true;
  }
});
