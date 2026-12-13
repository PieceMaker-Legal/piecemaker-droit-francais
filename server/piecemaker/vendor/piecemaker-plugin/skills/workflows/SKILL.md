---
name: workflows
description: "Create, update, test or remove a reusable Word workflow in the Workflows tab. Use this skill to automate a repeated task on a DOCX."
---

# Word workflows

Each workflow creates a button in the Word panel. All cases share the same workflows. Keep case data out of their definitions. Use French button labels and English agent instructions. Request an answer in the user's language.

1. Identify the expected result and the target passage. Ask only for missing information.
2. Run `pm workflows lister`. Reuse an existing workflow where possible. Override a built-in ID only on explicit request.
3. Choose an existing command from `pm --help` for deterministic work. Omit the `pm` prefix in `commande`. For the full source list, use `docx sources {document}`. The panel displays each item in `elements` using `statut` (vert, jaune or rouge), `titre`, `explication` and the clickable text `cible`.
4. Write a self-contained prompt with the goal, document, optional anchor, command, failure handling and decisions that require the lawyer. When no command applies, omit `commande` and explain that the workflow uses chat.
5. Save with `pm workflows ecrire --json '{"id":"verifier-entites","nom":"Vérifier les entités","ancre":"[DEMANDEUR]","prompt":"Check the names near {ancre} in {document}. Report uncertainties in French."}'`. Use lowercase letters, digits and hyphens in the ID.
6. Run `pm workflows tester <id> <document.docx>`. Correct any command failure and test again. Report where to find the button.
7. For removal, use `pm workflows retirer <id>`. Never edit `workflows.json` directly.

The panel expands `{document}` and `{ancre}` in both fields. It runs the command first. If the command fails, chat receives the prompt and the error. A prompt-only workflow starts chat directly.
