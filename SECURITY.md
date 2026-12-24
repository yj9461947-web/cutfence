# Security and privacy

CutFence is designed for comparing local videos you trust. The browser build runs without a network connection after loading. It does not upload media or save your session to browser storage. The clipboard button writes text on request. The command line uses FFmpeg and ffprobe installed on your machine. The GitHub Action processes video files on the selected runner.

- Keep your browser and FFmpeg updated. Use an isolated worker for media from unknown sources. The tool is not a sandbox.
- Review a batch manifest before running it. Jobs refer to local input paths. Use trusted rule files and inputs in CI.
- HTML exports include both images, names and notes. JSON and Markdown may contain file names. Review subtitles contain visual decisions and notes. Treat these files as private until reviewed. Diagnostic errors can include local paths. Check before sharing.
- The action needs no repository write token. Keep workflows read-only when processing pull requests. Use a trusted, reviewed action revision.

## Reporting

If a problem could expose data or affect system integrity, use the repository's **Security → Report a vulnerability** option when available. If private reporting is unavailable, open a minimal issue requesting a private contact route. Do not post sensitive details, client files or triggering media publicly.

The current development line is 0.3.x. Security fixes target the latest release line. Older builds are retained for comparison only.
