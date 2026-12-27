import { FRAGMENT, VERTEX } from "./shader";
import day from "./photos/day.webp";
import dayWide from "./photos/day-wide.webp";
import dusk from "./photos/dusk.webp";
import duskWide from "./photos/dusk-wide.webp";
import greyDay from "./photos/grey-day.webp";
import greyDayWide from "./photos/grey-day-wide.webp";
import greyDusk from "./photos/grey-dusk.webp";
import greyDuskWide from "./photos/grey-dusk-wide.webp";
import greyNight from "./photos/grey-night.webp";
import greyNightWide from "./photos/grey-night-wide.webp";
import mask from "./photos/mask.png";
import morning from "./photos/morning.webp";
import morningWide from "./photos/morning-wide.webp";
import night from "./photos/night.webp";
import nightWide from "./photos/night-wide.webp";
import sunset from "./photos/sunset.webp";
import sunsetWide from "./photos/sunset-wide.webp";

const PHOTOS = {
  day: [day, dayWide], dusk: [dusk, duskWide], morning: [morning, morningWide], night: [night, nightWide], sunset: [sunset, sunsetWide],
  greyDay: [greyDay, greyDayWide], greyDusk: [greyDusk, greyDuskWide], greyNight: [greyNight, greyNightWide],
};
// the photograph under rain clouds for each light, and its exposure: a grey sunset is a brighter grey dusk
const GREY = { morning: ["greyDay", 1], day: ["greyDay", 1], sunset: ["greyDusk", 1.15], dusk: ["greyDusk", 1], night: ["greyNight", 1] };
const HORIZON = 0.5094; // height of the horizon in the photographs
const UNIFORMS = ["R", "V", "S", "P", "T", "N", "M", "HY", "SA", "X", "DAY", "cL", "W", "WF", "FC", "A", "B", "K", "C", "D"];
const FRAME = 30; // ms between frames, about 30 a second

const calmQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

// A soft flash once in ten to twenty seconds that fades within one: never a flicker.
const lightning = (time) => {
  const turn = Math.floor(time / 15);
  const start = ((turn * 7919) % 50) / 10 + 2;
  const since = time - turn * 15 - start;
  return since < 0 ? 0 : 0.55 * Math.min(1, since / 0.08) * Math.exp(-since * 4.2);
};

/**
 * The background scene, one for the whole app.
 * setSky(sky) sets the light and the weather (sky.air).
 * setPose({ x, y, hy, alpha, moon }) places the sun and the horizon in pixels, setPose({ horizon }) only the horizon, as a share of the height.
 * setSoft(true) stills it for blurred screens.
 */
class SceneEngine {
  host = null;
  sky = null;
  target = null; // where the horizon and the sun should be
  now = null; // where they are drawn, easing towards the target
  air = { cloud: 0, rain: 0, snow: 0, fog: 0 }; // the weather as it is drawn, easing towards sky.air
  soft = false;
  still = false;
  flat = false;

  mount(host) {
    this.host = host;
    this.size = { w: host.clientWidth, h: host.clientHeight };
    this.textures = {};
    this.loading = {};
    this.wide = host.clientWidth >= 900;
    this.quality = Math.min(window.devicePixelRatio || 1, 2);
    this.slow = 0;
    this.flat = false;

    this.layers = ["a", "b"].map(() => {
      const el = document.createElement("div");
      el.className = "scene-photo";
      host.appendChild(el);
      return el;
    });
    this.canvas = document.createElement("canvas");
    this.canvas.className = "scene-canvas";
    host.appendChild(this.canvas);
    this.canvas.addEventListener("webglcontextlost", this.onLost);
    this.canvas.addEventListener("webglcontextrestored", this.onRestored);

    this.observer = new ResizeObserver(() => {
      this.size = { w: host.clientWidth, h: host.clientHeight };
      this.wake();
    });
    this.observer.observe(host);
    document.addEventListener("visibilitychange", this.wake);
    calmQuery.addEventListener?.("change", this.wake);

    if (this.compile()) this.load();
    else this.useFlat();
    this.wake();
    return () => this.unmount();
  }

  unmount() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.observer.disconnect();
    document.removeEventListener("visibilitychange", this.wake);
    calmQuery.removeEventListener?.("change", this.wake);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    this.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.host.replaceChildren();
    this.host = null;
    this.gl = null;
    this.at = null;
  }

  onLost = (e) => {
    e.preventDefault();
    this.at = null;
    this.textures = {};
    this.loading = {};
  };

  onRestored = () => {
    if (this.compile()) this.load();
    else this.useFlat();
  };

  setSky(sky) {
    this.sky = sky;
    if (this.host) this.load();
    this.wake();
  }

  setPose(pose) {
    this.target = pose;
    this.wake();
  }

  setSoft(soft) {
    this.soft = soft;
    this.wake();
  }

  // Stops the movement while content covers the scene.
  setStill(still) {
    if (this.still === still) return;
    this.still = still;
    this.wake();
  }

  compile() {
    const gl = this.canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return false;
    const shader = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source.trim());
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.at = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)]));
    gl.uniform1i(this.at.A, 0);
    gl.uniform1i(this.at.B, 1);
    gl.uniform1i(this.at.K, 2);
    gl.uniform1i(this.at.C, 3);
    gl.uniform1i(this.at.D, 4);
    this.gl = gl;
    return true;
  }

  photos() {
    const { a, b, air } = this.sky;
    return air.cloud > 0 ? [a, b, GREY[a][0], GREY[b][0]] : [a, b];
  }

  // Only the photographs this hour and this weather need are fetched; the next one arrives when its blend begins.
  async load() {
    if (this.flat || !this.at || !this.sky) return;
    const host = this.host;
    const need = [["mask", mask], ...this.photos().map((n) => [n, PHOTOS[n][this.wide ? 1 : 0]])];
    await Promise.allSettled(need.map(([name, url]) => (this.loading[name] ??= this.upload(name, url))));
    if (this.host !== host || !this.at) return;
    // a photograph that did not load is asked for again with the next change of the light
    if (this.textures.mask && this.textures[this.sky.a]) this.canvas.classList.add("on");
    else this.useFlat();
    this.wake();
  }

  async upload(name, url) {
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch (e) {
      delete this.loading[name];
      throw e;
    }
    const gl = this.gl;
    if (!gl || !this.at) return;
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    this.textures[name] = t;
  }

  // Without WebGL the photographs are shown as they are.
  useFlat() {
    this.flat = true;
    this.canvas.classList.remove("on");
    this.wake();
  }

  // Puts the horizon of the photograph on the horizon of the screen.
  frame(hy) {
    const { w, h } = this.size;
    const ph = Math.max((w * 16) / 9, (h - hy - 60) / (1 - HORIZON), hy / HORIZON);
    const pw = (ph * 9) / 16;
    return [-(pw - w) * 0.22, hy - HORIZON * ph, pw, ph];
  }

  wake = () => {
    if (!this.host || this.raf) return;
    this.raf = requestAnimationFrame(this.tick);
  };

  tick = (time) => {
    this.raf = 0;
    if (!this.host || !this.sky || document.hidden) return;
    const moving = !calmQuery.matches && !this.soft && !this.still && !this.flat && !!this.at;
    const dt = Math.min(200, time - (this.last || time - FRAME));
    if (moving && dt < FRAME) {
      this.wake();
      return;
    }
    this.last = time;
    this.ease(moving ? 1 - Math.exp(-dt / 170) : 1);
    if (this.flat) this.paintFlat();
    else this.draw(moving ? (time / 1000) % 4000 : 0);
    if (!moving) return;
    this.slow = this.slow * 0.92 + (dt > 62 ? 0.08 : 0);
    if (this.slow > 0.7 && this.quality > 0.7) {
      this.quality = Math.max(0.7, this.quality - 0.3);
      this.slow = 0;
    }
    this.wake();
  };

  ease(k) {
    // the weather comes slowly, and the clouds wait for their photographs
    const { air } = this.sky;
    const ready = this.flat || this.photos().every((n) => this.textures[n]);
    const slow = k < 1 ? k * 0.16 : 1;
    ["cloud", "rain", "snow", "fog"].forEach((n) => {
      const to = ready ? air[n] : this.air[n];
      this.air[n] = Math.abs(to - this.air[n]) < 0.004 ? to : this.air[n] + (to - this.air[n]) * slow;
    });
    const { w, h } = this.size;
    const to = this.target?.hy ? this.target : { x: w * 0.7, y: h * 0.4, hy: h * (this.target?.horizon || 0.47), alpha: 0, moon: false };
    const from = this.now;
    if (!from) {
      this.now = { ...to, lift: this.sky.lift };
      return;
    }
    const go = (a, b) => (Math.abs(b - a) < 0.02 ? b : a + (b - a) * k);
    const appears = from.alpha < 0.03;
    this.now = {
      x: appears ? to.x : go(from.x, to.x),
      y: appears ? to.y : go(from.y, to.y),
      hy: go(from.hy, to.hy),
      alpha: from.alpha + (to.alpha - from.alpha) * k,
      moon: to.moon,
      lift: from.lift + (this.sky.lift - from.lift) * k,
    };
  }

  paintFlat() {
    const [x, y, w, h] = this.frame(this.now.hy);
    const [a, b, greyA, greyB] = this.photos();
    (this.sky.air.cloud > 0.5 ? [greyA, greyB] : [a, b]).forEach((name, i) => {
      const s = this.layers[i].style;
      s.display = "block";
      s.background = `url(${PHOTOS[name][this.wide ? 1 : 0]}) ${x}px ${y}px / ${w}px ${h}px no-repeat`;
      s.opacity = i ? this.sky.t : 1;
    });
  }

  draw(time) {
    const { gl, at, sky, now, textures } = this;
    if (!at || !textures.mask) return;
    const a = textures[sky.a] || textures[sky.b] || this.shown;
    const b = textures[sky.b] || a;
    if (!a) return;
    this.shown = a;
    const q = this.soft ? 0.4 : this.quality;
    const w = Math.round(this.size.w * q);
    const h = Math.round(this.size.h * q);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    const { air } = this;
    const [greyA, gainA] = GREY[sky.a];
    const [greyB, gainB] = GREY[sky.b];
    const ga = textures[greyA] || textures[greyB] || a;
    const gb = textures[greyB] || ga;
    [a, b, textures.mask, ga, gb].forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    gl.viewport(0, 0, w, h);
    gl.uniform2f(at.R, w, h);
    gl.uniform2f(at.V, this.size.w, this.size.h);
    gl.uniform2f(at.S, now.x, now.y);
    gl.uniform4f(at.P, ...this.frame(now.hy));
    gl.uniform3f(at.cL, ...sky.glow);
    gl.uniform1f(at.T, time);
    gl.uniform1f(at.N, sky.night);
    gl.uniform1f(at.M, now.moon ? 1 : 0);
    gl.uniform1f(at.HY, now.hy);
    gl.uniform1f(at.SA, now.alpha);
    gl.uniform1f(at.X, sky.t);
    gl.uniform1f(at.DAY, now.lift);
    gl.uniform4f(at.W, air.cloud, air.rain, air.snow, air.fog);
    gl.uniform4f(at.WF, time, Math.min(0.32, 0.04 + sky.air.wind * 0.018), sky.air.storm && time ? lightning(time) : 0, gainA + (gainB - gainA) * sky.t);
    gl.uniform3f(at.FC, ...sky.low);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

export const scene = new SceneEngine();
