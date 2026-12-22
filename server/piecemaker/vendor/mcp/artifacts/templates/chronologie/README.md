# chronologie template

This timeline shows case events. A script formats the events in `data.js`. The page loads this file.

1. If the artifact does not exist, call `artifacts.Artifact.publish` with `{"type_url": "piecemaker://template/chronologie"}`. Use the artifact URL from the result for `<artifact>`.
2. Call `artifacts.ArtifactTemplates.read` with `{"type_url": "piecemaker://template/chronologie", "path": "references/format.md"}`.
3. Save the events in a file in the case folder. Use the format in `references/format.md`.
4. Call `artifacts.ArtifactTemplates.run` with `{"type_url": "piecemaker://template/chronologie", "script": "build", "args": ["<file>"], "url": "<artifact>"}`. The script writes `Artifacts/chronologie/data.js` and returns the command to publish it.
5. Call `artifacts.Artifact.publish` with `{"url": "<artifact>", "files": {"data.js": "Artifacts/chronologie/data.js"}}`.

To update the timeline, run the script again. Then publish `data.js` again. The page stays the same.
