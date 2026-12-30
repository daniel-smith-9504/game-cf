(function installMobileCompatibilityPolyfills(root) {
  "use strict";

  // The Android shell runs the game inside system WebViews as old as
  // Chromium 60 (for example a Xiaomi Mi 9 whose MIUI WebView was never
  // updated past its Android 9 stock engine). Shared game sources avoid
  // post-ES2017 syntax such as optional chaining and nullish coalescing,
  // but a few standard-library additions postdate those engines, so this
  // script installs focused polyfills before any game script executes.
  // It must stay free of `globalThis` and of those newer operators on
  // purpose; the bundle test scans every script for them.

  function defineMissing(object, key, value) {
    if (object && typeof object[key] !== "function") {
      Object.defineProperty(object, key, {
        value,
        writable: true,
        configurable: true
      });
    }
  }

  // `globalThis` shipped in Chromium 71; every shared module closes with
  // `})(globalThis)`, so the alias has to exist before they parse-run.
  if (typeof root.globalThis === "undefined") {
    Object.defineProperty(root, "globalThis", {
      value: root,
      writable: true,
      configurable: true
    });
  }

  // Object.fromEntries shipped in Chromium 73.
  defineMissing(Object, "fromEntries", function fromEntries(entries) {
    const result = {};
    if (!entries || typeof entries[Symbol.iterator] !== "function") {
      throw new TypeError("Object.fromEntries requires an iterable");
    }
    for (const entry of entries) {
      if (!entry) throw new TypeError("Iterator value must be an entry object");
      result[entry[0]] = entry[1];
    }
    return result;
  });

  // Array.prototype.at shipped in Chromium 92.
  defineMissing(Array.prototype, "at", function at(index) {
    const length = this.length;
    let position = arguments.length === 0 ? 0 : Math.floor(Number(index));
    if (Number.isNaN(position)) position = 0;
    if (position < 0) position += length;
    if (position < 0 || position >= length) return undefined;
    return this[position];
  });

  // Array.prototype.flat and flatMap shipped in Chromium 69.
  defineMissing(Array.prototype, "flat", function flat() {
    const depth = arguments.length === 0
      ? 1
      : Math.floor(Number(arguments[0]));
    const result = [];
    const flatten = (items, remaining) => {
      for (const item of items) {
        if (Array.isArray(item) && remaining > 0) {
          flatten(item, remaining - 1);
        } else {
          result.push(item);
        }
      }
    };
    flatten(this, Number.isNaN(depth) ? 0 : depth);
    return result;
  });

  defineMissing(Array.prototype, "flatMap", function flatMap(callback, thisArg) {
    const mapped = [];
    for (let index = 0; index < this.length; index += 1) {
      const item = callback.call(thisArg, this[index], index, this);
      if (Array.isArray(item)) {
        for (const nested of item) mapped.push(nested);
      } else {
        mapped.push(item);
      }
    }
    return mapped;
  });

  // Element.prototype.replaceChildren shipped in Chromium 86; the shared
  // application screen code uses it for every roster/status refresh.
  if (typeof root.Element === "function" &&
      typeof root.Element.prototype.replaceChildren !== "function") {
    defineMissing(root.Element.prototype, "replaceChildren",
      function replaceChildren() {
        while (this.firstChild) this.removeChild(this.firstChild);
        for (let index = 0; index < arguments.length; index += 1) {
          const node = arguments[index];
          if (node === null || node === undefined) continue;
          this.appendChild(typeof node === "string"
            ? root.document.createTextNode(node)
            : node);
        }
        return this;
      });
  }
})((typeof window === "object" && window) ||
  (typeof globalThis === "object" && globalThis) ||
  (typeof self === "object" && self) ||
  this);
