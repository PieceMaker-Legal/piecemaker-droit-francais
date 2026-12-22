# Event file format

For JSON, use an array of objects. For CSV, use the same field names in the header row. Separate fields with `,` or `;`.

| Field | Required | Meaning |
|---|---|---|
| `date` | Yes | `AAAA-MM-JJ` (year, month, day). If the day is unknown, use `AAAA-MM` or `AAAA`. |
| `titre` | Yes | What happened, in one sentence |
| `piece` | No | Number in the exhibit list or path to the exhibit that supports the event |
| `detail` | No | More information or a short quote from the exhibit |
| `type` | No | `fait`, `procedure` or `echeance`. The script uses `fait` for a missing, null or empty type and rejects other unknown values. This value sets the marker color. |

The page marks events without an exhibit as “non sourcé”. The script rejects invalid dates and identifies them.
