# CuePatch

Fix a subtitle track that starts too late, remove accidental overlaps, or convert between SRT and WebVTT. CuePatch works in a browser and keeps your files on your device.

## Try it in a minute

Download the project ZIP, extract it, and open **index.html** in a modern browser. Keep the other files in the same folder. There are no packages to install, accounts to create, or services to run.

1. Start with the built-in example. The first two captions overlap by 200 milliseconds.
2. Turn on **Trim earlier captions**. The first caption now ends exactly when the second begins.
3. Enter **-250** to move the whole track a quarter second earlier. If captions appear too early instead, use a positive number.
4. Choose **WebVTT** and check the preview. The first caption should now run from `00:00:00.750` to `00:00:03.750`.
5. Use **Save VTT** to download the result, or copy the text.

To work with your own subtitles, choose **Open file**, drop a file on **Source**, or replace the example text. Save your edits before closing the tab. CuePatch does not keep a history.

## What happens to the file?

- Opening a file resets the shift and repair controls. The original file stays untouched.
- All changes are calculated from the source text, so clicking a control twice never reapplies an earlier shift.
- Repair shortens a caption only if it runs into the next one. Leave it off for intentionally simultaneous speakers. Identical start times require manual editing if repair is on.
- Negative start times, invalid ranges, missing caption text and out-of-order cues block export. Correct the source or adjust the shift to continue.
- SRT output renumbers the captions. WebVTT identifiers and cue settings survive WebVTT export. Converting to SRT omits those fields and displays a warning.

## Supported files

Use plain UTF-8 SRT or WebVTT with a blank line between captions, up to 5 MiB per file. Times need three fractional digits. WebVTT needs a plain `WEBVTT` header followed by a blank line.

This editor handles a constant offset, not gradual timing drift. It does not translate inline markup between formats. WebVTT notes, style blocks, regions, header metadata, inline timing tags and SRT positioning data are unsupported. Review the result in your video player before publishing.

## Development

The interface uses HTML, CSS and plain JavaScript. Timing logic lives in `captions.js` and browser interactions live in `app.js`. To run the tests with Node.js 20 or newer, use `node --test captions.test.js`.

See [CONTRIBUTING.md](CONTRIBUTING.md) for ways to help. Released under the [MIT License](LICENSE).
