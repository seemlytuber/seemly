"use strict";
const $ = id => document.getElementById(id);
const source = $("source");
const offset = $("offset");
const format = $("format");
const repair = $("repair");
const output = $("output");
const example = `1
00:00:01,000 --> 00:00:04,200
I filmed the same street twice.

2
00:00:04,000 --> 00:00:06,500
Once at sunrise.

3
00:00:07,000 --> 00:00:09,800
And again after the rain.`;
let fileName = "";
let revision = 0;

function update() {
  $("saveLabel").textContent = "Save " + format.value.toUpperCase();
  $("feedback").textContent = "";
  output.value = "";
  $("stats").textContent = "";
  $("copy").disabled = $("save").disabled = true;
  $("copy").textContent = "Copy text";
  if (!source.value.trim()) return;
  try {
    const input = CuePatch.parse(source.value);
    const { cues, trimmed, overlaps } = CuePatch.transform(input, offset.valueAsNumber, repair.checked);
    if (format.value === "srt" && cues.some(cue => cue.id || cue.settings)) {
      $("feedback").textContent = "SRT export omits WebVTT identifiers and positioning. Choose WebVTT to keep them.";
    }
    const count = cues.length + (cues.length === 1 ? " caption" : " captions");
    const detail = overlaps ? overlaps + (overlaps === 1 ? " overlap" : " overlaps") :
      trimmed ? trimmed + " trimmed" : "No overlaps";
    $("stats").textContent = count + " · " + detail;
    output.value = CuePatch.serialize(cues, format.value);
    $("copy").disabled = $("save").disabled = false;
  } catch (error) {
    $("feedback").textContent = error.message;
  }
}

function reset() {
  offset.value = "0";
  repair.checked = false;
  format.value = source.value.trimStart().startsWith("WEBVTT") ? "vtt" : "srt";
  update();
}

function load(text, name) {
  if (source.value && source.value !== example && source.value !== text &&
      !confirm("Replace the current captions? Unsaved changes will be lost.")) return;
  revision++;
  fileName = name;
  source.value = text;
  $("filename").textContent = name || "Paste or drop a file";
  reset();
}

async function read(file) {
  if (!file) return;
  const request = ++revision;
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error("Choose a file up to 5 MiB.");
    const content = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
    if (revision !== request) return;
    if (!content.trim() || content.includes("\0")) throw new Error("Choose a nonempty UTF-8 subtitle file.");
    load(content, file.name);
  } catch (e) {
    if (revision === request) $("feedback").textContent = e instanceof TypeError ?
      "Could not decode this file. Save it as UTF-8 and try again." : e.message;
  }
}

$("open").onclick = () => $("file").click();
$("file").onchange = event => {
  read(event.target.files[0]);
  event.target.value = "";
};
source.ondragover = event => {
  event.preventDefault();
  source.classList.add("hover");
};
source.ondragleave = () => source.classList.remove("hover");
source.ondrop = event => {
  event.preventDefault();
  source.classList.remove("hover");
  read(event.dataTransfer.files[0]);
};
source.oninput = () => {
  revision++;
  $("filename").textContent = "Edited text";
  update();
};
for (const field of [offset, repair, format]) field.oninput = update;
for (const button of document.querySelectorAll("[data-step]")) {
  button.onclick = () => {
    offset.value = (offset.valueAsNumber || 0) + Number(button.dataset.step);
    update();
  };
}
$("sample").onclick = () => load(example, "example.srt");
$("clear").onclick = () => load("", "");
$("reset").onclick = reset;
$("copy").onclick = async () => {
  const text = output.value;
  try {
    await navigator.clipboard.writeText(text);
    if (output.value === text) $("copy").textContent = "Copied!";
  } catch {
    output.focus();
    output.select();
    $("feedback").textContent = "Text selected. Press Ctrl+C or Command+C to copy.";
  }
};
$("save").onclick = () => {
  const file = new Blob([output.value], { type: "text/plain;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = (fileName.replace(/\.(vtt|srt)$/i, "") || "captions") + "-edited." + format.value;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};
load(example, "example.srt");
