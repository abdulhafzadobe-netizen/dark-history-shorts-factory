import {Config} from '@remotion/cli/config';

// Conservative, stable MVP settings (Remotion 4.0.x API).
Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
Config.setConcurrency(2);
// Chromium renderer: leave default/auto. Do NOT force swangle without a proven WebGL failure.
