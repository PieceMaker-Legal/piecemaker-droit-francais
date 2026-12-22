# chronologie template

This timeline shows case events. A script formats the events in `data.js`. The page loads this file.

1. Call `artifacts.ArtifactTemplates.read` with `{"type_url": "piecemaker://template/chronologie", "path": "references/format.md"}`.
2. Save the events in a `.json` or `.csv` file in the case folder. Use any file name. Use the format in `references/format.md`.
3. Call `artifacts.ArtifactTemplates.run` with `{"type_url": "piecemaker://template/chronologie", "script": "build", "args": ["<file>"]}`. To update an existing timeline, add its artifact URL as `url`.
4. Call `artifacts.Artifact.publish` with the parameters from the script. The call uses `type_url` to create a timeline or `url` to update it. Both calls include `{"files": {"data.js": "Artifacts/chronologie/data.js"}}`.
