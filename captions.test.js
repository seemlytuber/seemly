const test = require("node:test");
const assert = require("node:assert/strict");
const { parse, transform, serialize, stamp } = require("./captions.js");

const sample = "1\n00:00:01,000 --> 00:00:03,500\nFirst\nline\n\n2\n00:00:03,000 --> 00:00:04,100\nSecond\n";

test("SRT with BOM, CRLF and whitespace-only separators", () => {
  const input = "\uFEFF" + sample.replace("\n\n", "\n  \n").replaceAll("\n", "\r\n");
  assert.equal(serialize(parse(input), "srt"), sample);
});
test("UTF-8, identifiers, settings and short WebVTT timestamps", () => {
  const input = "WEBVTT\n\nA\n01:00.000 --> 01:02.000 align:start\n¡Hola! 水\n";
  const cues = parse(input);
  assert.equal(serialize(cues, "vtt"), input.replaceAll("01:", "00:01:"));
  assert.equal(serialize(cues, "srt"), "1\n00:01:00,000 --> 00:01:02,000\n¡Hola! 水\n");
});
test("hour rollovers and long videos", () => {
  assert.equal(stamp(3599999), "00:59:59,999");
  assert.equal(stamp(3600000, "vtt"), "01:00:00.000");
  assert.equal(stamp(360000000), "100:00:00,000");
});
test("shift and trim without changing the original", () => {
  const original = parse(sample);
  const result = transform(original, -1000, true);
  assert.equal(result.trimmed, 1);
  assert.equal(result.cues[0].start, 0);
  assert.equal(result.cues[0].end, 2000);
  assert.equal(result.cues[1].end, 3100);
  assert.equal(serialize(original, "srt"), sample);
  assert.equal(transform(original, 50, false).overlaps, 1);
});
test("block negative starts, fractions, and invalid cue order", () => {
  assert.throws(() => transform(parse(sample), -1001, false), /before zero/);
  assert.throws(() => transform(parse(sample), 1.1, false), /whole number/);
  assert.throws(() => transform(parse(sample).reverse(), 0, false), /order/);
});
test("do not create zero-duration cues when repairing", () => {
  const cues = parse(sample.replace("03,000", "01,000"));
  assert.throws(() => transform(cues, 0, true), /Identical/);
  assert.equal(transform(cues, 0, false).cues.length, 2);
});
test("reject malformed input instead of silently skipping captions", () => {
  for (const bad of ["", "WEBVTT", sample.replace("01,000", "60,000"),
    sample.replace("01,000", "04,000"), sample.replace("\n\n", "\n"),
    sample.replace("Second", ""), sample.replace("Second", "<00:03.100>Hi"),
    "WEBVTT\n\nNOTE test\n\n" + sample, "WEBVTT\n" + sample]) {
    assert.throws(() => parse(bad));
  }
});
test("SRT to VTT and back preserves multiline captions and times", () => {
  assert.equal(serialize(parse(serialize(parse(sample), "vtt")), "srt"), sample);
});
