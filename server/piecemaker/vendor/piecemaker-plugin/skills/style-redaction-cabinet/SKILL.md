---
name: style-redaction-cabinet
description: "Use the firm's writing rules and Word templates when drafting or reviewing French legal documents and correspondence."
---

# Firm drafting style

## Word

Start with `docx-cli` for the Word workflow. Use this skill for drafting rules, templates and the creation script. Run `python3 <skill-directory>/scripts/style-docx.py etat` before creation. If no profile exists, offer configuration and use the default profile if declined. Use `creer` as described in `docx-cli`. Keep the document in French unless requested otherwise.

## Documents

| Document | Règles | Template |
| --- | --- | --- |
| E-mails | [styles/e-mails.md](styles/e-mails.md) | Aucun |
| Citations | [styles/citations.md](styles/citations.md) | Aucun |
| Assignation | [styles/assignation.md](styles/assignation.md) | [templates/assignation.docx](templates/assignation.docx) |
| Mise en demeure | [styles/mise-en-demeure.md](styles/mise-en-demeure.md) | Aucun |
| Conclusions en défense | [styles/conclusions-en-defense.md](styles/conclusions-en-defense.md) | Aucun |
| Conclusions d'appel | [styles/conclusions-appel.md](styles/conclusions-appel.md) | Aucun |

The `type` front matter distinguishes document templates (`document`) from common rules (`regle-generale`). Catala lists document templates only.

If a requested document type is missing, add a row with “Règle à rédiger à partir de la session <ID de ta session>”. If that note already exists, suggest a separate session using [new-style.md](new-style.md).
