// note to self: never touch JS ever again

/**
 *
 * @param {string} msg
 */
function setError(msg) {
  document.getElementById("error-text").style.display = "block";
  document.getElementById("the-actual-error-text").innerText = msg;
}

function resetError() {
  document.getElementById("error-text").style.display = "none"
  document.getElementById("the-actual-error-text").innerText = ""
}

/**
 *
 * @param {string} str
 * @returns {boolean}
 */
function hasNonAscii(str) {
  // Source - https://stackoverflow.com/a/13522792
  // Posted by alex, modified by community. See post 'Timeline' for change
  // history Retrieved 2026-12-02, License - CC BY-SA 3.0
  return [...str ].some(char => char.charCodeAt(0) > 127);
}

/**
 *
 * @param {boolean} ok
 */
function assert(ok) {
  if (!ok)
    throw "assertion failed";
}

/**
 *
 * @param {WebAssembly.Exports} exports
 * @param {string} mangled
 * @returns
 */
function demangle(exports, mangled) {
  resetError();
  const input_ptr = exports.alloc(mangled.length)
  if (input_ptr === 0) {
    setError("malloc failed");
    return;
  }

  {
    const mem_view = new Uint8Array(exports.memory.buffer);
    const encoder = new TextEncoder;

    const bytes = encoder.encode(mangled);

    assert(bytes.length === mangled.length);

    mem_view.set(bytes, input_ptr);
  }

  const skip_underscore_prefix =
      document.getElementById("skip_underscore_prefix").checked;

  const out =
      exports.demangleOne(input_ptr, mangled.length, skip_underscore_prefix);
  {
    const mem_view = new Uint8Array(exports.memory.buffer);
    const decoder = new TextDecoder;

    let end_offset = out;
    while (end_offset < mem_view.length && mem_view[end_offset] !== 0) {
      ++end_offset;
    }

    const slice = mem_view.subarray(out, end_offset);
    const decoded = decoder.decode(slice);
    return decoded;
  }
}

function clickListener() {
  WebAssembly.instantiateStreaming(fetch("edg_decode_wasm.wasm"), {env : {}})
      .then((obj) => {
        const exports = obj.instance.exports

        /**
         * @type {string}
         */
        const input = document.getElementById("input").value;
        if (hasNonAscii(input)) {
          setError("input has non ascii characters");
          return;
        } else
          resetError();

        const functions = input.split(/[^a-zA-Z0-9_$]+/).filter(Boolean);

        document.getElementById("output").value = "";
        functions.forEach(s => {
          const demangled = demangle(exports, s);
          // console.log(demangled);
          document.getElementById("output").value =
              document.getElementById("output").value.concat(
                  demangled.concat("\n"));
        })
      })
      .catch((e) => { setError(String.concat("WASM error: ", e)); });
}

document.getElementById("input").addEventListener("input",
                                                  () => clickListener());

document.getElementById("skip_underscore_prefix")
    .addEventListener("change", () => clickListener());