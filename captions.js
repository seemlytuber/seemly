// CuePatch keeps times as integer milliseconds throughout.
const CuePatch = (() => {
  "use strict";

  function parseTime(value) {
    const parts = /^(?:(\d{2,}):)?([0-5]\d):([0-5]\d)[.,](\d{3})$/.exec(value);
    if (!parts) throw new Error("Expected hh:mm:ss,mmm or mm:ss.mmm");
    const [, h = "0", m, s, ms] = parts;
    const result = ((Number(h) * 60 + Number(m)) * 60 + Number(s)) * 1000 + Number(ms);
    if (!Number.isSafeInteger(result)) throw new Error("Timestamp too large");
    return result;
  }

  function stamp(time, format = "srt") {
    const pad = n => String(n).padStart(2, "0");
    const h = Math.floor(time / 3600000);
    const m = Math.floor(time / 60000) % 60;
    const s = Math.floor(time / 1000) % 60;
    const ms = String(time % 1000).padStart(3, "0");
    return [h, m, s].map(pad).join(":") + (format === "vtt" ? "." : ",") + ms;
  }

  function parse(source) {
    const data = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n")
      .replace(/^[ \t]+$/gm, "").replace(/^\n+|\n+$/g, "");
    if (!data) throw new Error("Paste captions or open a file to begin.");
    const blocks = data.split(/\n{2,}/);
    const isVtt = /^WEBVTT(?:[ \t\n]|$)/.test(blocks[0]);
    if (isVtt) {
      if (blocks[0].includes("-->")) throw new Error("Add a blank line after the WEBVTT header.");
      if (blocks.shift().trim() !== "WEBVTT") throw new Error("Only plain WEBVTT headers are supported.");
    }
    if (!blocks.length) throw new Error("No captions found.");
    return blocks.map((block, i) => {
      const lines = block.split("\n");
      const error = reason => new Error("Block " + (i + 1) + " — " + reason);
      if (isVtt && /^(NOTE|REGION|STYLE)(\s|$)/.test(lines[0])) {
        throw error("Remove comments, regions and styles before importing.");
      }
      let id = "";
      if (!lines[0].includes("-->")) id = lines.shift().trim();
      if (!isVtt && id && !/^\d+$/.test(id)) throw error("Expected an SRT number or a timestamp.");
      const timing = /^(\S+)\s+-->\s+(\S+)(.*)$/.exec((lines.shift() || "").trim());
      if (!timing) throw error("Check the timestamp line and the --> separator.");
      let start, end;
      try {
        start = parseTime(timing[1]);
        end = parseTime(timing[2]);
      } catch (e) { throw error(e.message); }
      const settings = timing[3].trim();
      if (settings && !isVtt) throw error("SRT positioning data is unsupported.");
      if (end <= start) throw error("The end must be later than the start.");
      if (!lines.join("").trim()) throw error("Caption text is missing.");
      if (lines.some(line => line.includes("-->"))) throw error("Separate captions with a blank line.");
      const text = lines.join("\n");
      if (/<\d{2,}:\d{2}/.test(text)) throw error("Inline timestamps cannot be shifted safely.");
      return { id: isVtt ? id : "", start, end, settings, text };
    });
  }

  function transform(cues, offset, repair) {
    if (!Number.isSafeInteger(offset)) throw new Error("Enter a whole number of milliseconds.");
    let trimmed = 0, overlaps = 0;
    const result = cues.map((cue, i) => {
      const start = cue.start + offset;
      let end = cue.end + offset;
      if (start < 0) throw new Error("Caption " + (i + 1) + " would start before zero. Use a smaller shift.");
      if (!Number.isSafeInteger(end)) throw new Error("Timestamp too large.");
      const next = cues[i + 1];
      if (next && next.start < cue.start) throw new Error("Put captions in start-time order at caption " + (i + 2) + ".");
      if (next && cue.end > next.start) {
        overlaps++;
        if (repair) {
          if (next.start === cue.start) throw new Error("Identical start times. Edit them or turn off overlap repair.");
          end = next.start + offset;
          trimmed++;
        }
      }
      return { ...cue, start, end };
    });
    return { cues: result, trimmed, overlaps: overlaps - trimmed };
  }

  function serialize(cues, format) {
    if (!["srt", "vtt"].includes(format)) throw new Error("Unknown export format.");
    const vtt = format === "vtt";
    const blocks = cues.map(({ id, start, end, settings, text }, i) => {
      const label = vtt ? (id ? id + "\n" : "") : (i + 1) + "\n";
      const tail = vtt && settings ? " " + settings : "";
      return label + stamp(start, format) + " --> " + stamp(end, format) + tail + "\n" + text;
    });
    return (vtt ? "WEBVTT\n\n" : "") + blocks.join("\n\n") + "\n";
  }

  return { parse, transform, serialize, stamp };
})();
if (typeof module !== "undefined") module.exports = CuePatch;
