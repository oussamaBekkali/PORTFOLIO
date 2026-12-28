# Export quality control

## Technical checks

- **Video:** MP4, H.264/AVC Constrained Baseline, 1920 × 1080, progressive, 60/1 fps.
- **Picture duration:** exactly 42.000 s; 2,520 samples, 100 ticks per frame at the MP4 track's 6,000 Hz timebase.
- **Audio:** AAC-LC, stereo, 48 kHz. The MP4 audio track is 42.021 s (AAC frame padding); picture remains exactly 42.000 s.
- **Decode:** GStreamer OpenH264 decoded the complete video track; AAC decoder decoded the complete audio track. One still per second was extracted across the full duration.
- **Visual review:** reviewed the decoded contact sheet in `contact-sheet-decoded.png` and full-resolution decoded frames from identity, skills, portfolio-capture, and final-card scenes. Verified the site capture, Dalbi's sharp pixel art, the aperture reveal, and the final text.
- **Master audio:** 42.000 s, 48 kHz, stereo, 16-bit PCM. Sample peak −2.88 dBFS; channel RMS −15.34/−15.38 dBFS.

The local environment did not provide an EBU R128/LUFS meter or a realtime listening setup. LUFS, encoded true peak, and subjective loudness translation were not measured or claimed. The original synth mix is retained as a WAV for independent listening and further mastering.

## Editorial review

- All six requested story beats are present in order.
- The final decoded contact sheet covers the scan/search, identity, Dalbi's entrance and speech, attribute sorting, genuine portfolio capture, and end card.
- No extra project, feature, proficiency level, statistic, or achievement was fabricated. The portfolio itself is the only verified work sample in the available source.
- Final link text matches the actual GitHub and LinkedIn destinations; no unsupported email or portfolio domain is added.
