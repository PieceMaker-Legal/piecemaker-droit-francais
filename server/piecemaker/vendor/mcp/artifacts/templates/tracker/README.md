# tracker template

The artifact database (capability `db`) stores the list items outside the page. The lawyer adds and checks items in the tab. Use `artifacts.ArtifactData.list` to read items. You can write items without publishing the page again.

If the artifact does not exist, call `artifacts.Artifact.publish` with `{"type_url": "piecemaker://template/tracker"}` to get its URL for `<artifact>`.

- Use the `items` collection. Each document has this format: `{ "text": string, "done": boolean, "due"?: "AAAA-MM-JJ", "owner"?: string, "order": number }`.
- To add an item, call `artifacts.ArtifactData.set` with `{"url": "<artifact>", "collection": "items", "doc_id": "<id>", "data": {"text": "Review", "done": false, "order": 1}}`.
- To check the item, call `artifacts.ArtifactData.update` with `{"url": "<artifact>", "collection": "items", "doc_id": "<id>", "data": {"done": true}, "if_version": 1}`. Replace `1` with the version you read.
- Change the labels and fields that the page shows. Keep `window.artifact.db` to read and write items.
