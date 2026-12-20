/**
 * Verifies the rendered MP4 with ffprobe.
 * Expected (MVP): 1080x1920, 30fps, ~10s, ~300 frames, non-empty, readable.
 * Exits non-zero on any mismatch. Requires ffprobe on PATH
 * (preinstalled on GitHub ubuntu-latest runners; locally: apt/p brew install ffmpeg).
 */
import {execFileSync} from 'node:child_process';
import {existsSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {GLOBAL_STYLE} from '../src/config/globalStyle';

const OUT = join(process.cwd(), 'out', 'mvp-history-short-10s.mp4');

function fail(message: string): never {
  console.error(`VERIFY RENDER FAILED: ${message}`);
  process.exit(1);
}

function main() {
  if (!existsSync(OUT)) fail(`output missing: ${OUT} — did the render step run?`);
  const size = statSync(OUT).size;
  if (size === 0) fail(`output is empty (0 bytes): ${OUT}`);
  console.log(`file: ${OUT} (${size} bytes)`);

  let jsonOut: string;
  try {
    jsonOut = execFileSync(
      'ffprobe',
      ['-v', 'error', '-select_streams', 'v:0', '-count_frames',
       '-show_entries', 'stream=width,height,r_frame_rate,avg_frame_rate,nb_frames,nb_read_frames,duration,codec_name',
       '-show_entries', 'format=duration', '-of', 'json', OUT],
      {encoding: 'utf8'},
    );
  } catch (e) {
    fail(`ffprobe could not read the file (is ffmpeg/ffprobe installed?): ${(e as Error).message}`);
  }

  const data = JSON.parse(jsonOut!);
  const stream = data.streams?.[0];
  if (!stream) fail('no video stream found by ffprobe');
  console.log(`stream: codec=${stream.codec_name} ${stream.width}x${stream.height} fps=${stream.avg_frame_rate || stream.r_frame_rate} frames=${stream.nb_read_frames || stream.nb_frames} duration=${data.format?.duration || stream.duration}s`);

  if (stream.width !== GLOBAL_STYLE.width || stream.height !== GLOBAL_STYLE.height) {
    fail(`dimensions must be ${GLOBAL_STYLE.width}x${GLOBAL_STYLE.height}, got ${stream.width}x${stream.height}`);
  }

  const fpsStr: string = stream.avg_frame_rate && stream.avg_frame_rate !== '0/0' ? stream.avg_frame_rate : stream.r_frame_rate;
  const [num, den] = fpsStr.split('/').map(Number);
  const fps = den ? num / den : Number(fpsStr);
  if (!fps || Math.abs(fps - GLOBAL_STYLE.fps) > 0.5) {
    fail(`fps must be ${GLOBAL_STYLE.fps}, got ${fpsStr} (${fps})`);
  }

  const duration = Number(data.format?.duration ?? stream.duration);
  if (!duration || duration < 9 || duration > 11) {
    fail(`duration must be ~10s (9-11s tolerance), got ${duration}s`);
  }

  const frames = Number(stream.nb_read_frames || stream.nb_frames || 0);
  if (frames && (frames < 290 || frames > 310)) {
    fail(`frame count must be ~300 (290-310 tolerance), got ${frames}`);
  }

  console.log(` dimensions=${stream.width}x${stream.height} fps=${fps} frames=${frames || 'n/a'} duration=${duration.toFixed(2)}s size=${size}bytes`);
  console.log('VERIFY RENDER PASSED');
}

main();
