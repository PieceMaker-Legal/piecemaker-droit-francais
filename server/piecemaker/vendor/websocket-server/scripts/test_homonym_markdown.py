import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import convert_and_scan_pipeline as pipeline


FIRST_TEXT = "Piece fictive de Alice Martin. MARQUEUR-ALPHA-4471.\n"
SECOND_TEXT = "Piece fictive de Bruno Lefevre. MARQUEUR-BETA-9083.\n"


class HomonymMarkdownTests(unittest.TestCase):
    def setUp(self):
        environment = mock.patch.dict(os.environ, {"PYTHONUTF8": "1"})
        environment.start()
        self.addCleanup(environment.stop)

        workspace = tempfile.TemporaryDirectory()
        self.addCleanup(workspace.cleanup)
        root = Path(workspace.name)
        self.case_root = root / "dossier"
        self.output = root / "sortie"
        self.first = self.case_root / "a" / "exemple.txt"
        self.second = self.case_root / "b" / "exemple.txt"
        for source, text in ((self.first, FIRST_TEXT), (self.second, SECOND_TEXT)):
            source.parent.mkdir(parents=True)
            source.write_text(text, encoding="utf-8")

        self.state = root / "state.json"

    def run_incremental(self, sources):
        def convert(source, output, engine, output_name):
            target = Path(output) / f"{output_name}.md"
            target.write_text(Path(source).read_text(encoding="utf-8"), encoding="utf-8")
            return True, str(target), None

        def scan(worker, markdown, output, context, completed):
            (Path(output) / f"{Path(markdown).stem}_sensitive_map.json").write_text("{}", encoding="utf-8")
            return True

        argv = ["pipeline", "--skip-existing", "--engine", "markitdown", "--output", str(self.output),
                "--case-root", str(self.case_root), "--state-file", str(self.state), "--database", "test.db", *map(str, sources)]
        with (
            mock.patch("sys.argv", argv),
            mock.patch("builtins.print") as output,
            mock.patch.object(pipeline, "load_reserved_codes", return_value=set()),
            mock.patch.object(pipeline, "read_mapping_seed", return_value={}),
            mock.patch.object(pipeline, "start_scanner_worker", return_value=None),
            mock.patch.object(pipeline, "wait_for_worker_ready", return_value=True),
            mock.patch.object(pipeline, "convert_file", side_effect=convert) as converter,
            mock.patch.object(pipeline, "scan_file_via_worker", side_effect=scan) as scanner,
        ):
            self.assertEqual(pipeline.main(), 0)
        ready = [json.loads(call.args[0].removeprefix("CONVERSION_READY:")) for call in output.call_args_list
                 if call.args and str(call.args[0]).startswith("CONVERSION_READY:")]
        converted = [call.args[0] for call in converter.call_args_list]
        self.assertEqual(ready, [
            {"file": source.relative_to(self.case_root).as_posix(), "markdown": Path(call.args[1]).name,
             "reused": str(source) not in converted}
            for source, call in zip(sources, scanner.call_args_list)
        ])
        return converted, [Path(call.args[1]) for call in scanner.call_args_list]

    def legacy_markdown(self, source, recorded=True):
        self.output.mkdir(exist_ok=True)
        legacy = self.output / f"{source.stem}.md"
        legacy.write_text("Legacy text", encoding="utf-8")
        if recorded:
            pipeline.update_processing_state(self.state, str(self.case_root), [str(source)], "converted")
        return legacy

    def assert_reconverted(self, sources):
        converted, scanned = self.run_incremental(sources)
        names = pipeline.markdown_stems_for_batch(list(map(str, sources)), str(self.case_root))
        self.assertEqual(converted, list(map(str, sources)))
        self.assertEqual(scanned, [self.output / f"{name}.md" for name in names.values()])

    def test_reuses_full_legacy_name_for_scan_without_copy(self):
        source = self.first.rename(self.first.with_name("a" * 81 + ".v1.txt"))
        legacy = self.legacy_markdown(source)
        self.assertEqual(self.run_incremental([source]), ([], [legacy]))
        self.assertEqual(list(self.output.glob("*.md")), [legacy])
        self.assertEqual(legacy.read_text(encoding="utf-8"), "Legacy text")

    def test_reconverts_legacy_homonyms_across_case_and_unicode_forms(self):
        first = self.first.rename(self.first.with_name("Épreuve.txt"))
        second = self.second.rename(self.second.with_name("e\u0301PREUVE.txt"))
        self.legacy_markdown(first)
        self.legacy_markdown(second)
        self.assert_reconverted([first, second])

    def test_reconverts_changed_source_with_legacy_markdown(self):
        self.legacy_markdown(self.first)
        self.first.write_text("Updated text", encoding="utf-8")
        self.assert_reconverted([self.first])

    def test_reconverts_legacy_markdown_without_state_entry(self):
        self.legacy_markdown(self.first, recorded=False)
        self.assert_reconverted([self.first])

    def test_single_source_uses_stable_digest_name(self):
        names = pipeline.markdown_stems_for_batch([str(self.first)], str(self.case_root))
        self.assertEqual(names[str(self.first)], f"exemple-{pipeline._source_digest(str(self.first), str(self.case_root))}")

    def test_incremental_sources_keep_stable_distinct_names(self):
        first_name = pipeline.markdown_stems_for_batch([str(self.first)], str(self.case_root))[str(self.first)]
        second_name = pipeline.markdown_stems_for_batch([str(self.second)], str(self.case_root))[str(self.second)]
        together = pipeline.markdown_stems_for_batch([str(self.first), str(self.second)], str(self.case_root))

        self.assertEqual(together[str(self.first)], first_name)
        self.assertEqual(together[str(self.second)], second_name)
        self.assertNotEqual(first_name, second_name)

    def test_literal_digest_suffix_source_does_not_collide(self):
        first_name = pipeline.markdown_stems_for_batch([str(self.first)], str(self.case_root))[str(self.first)]
        literal = self.case_root / "c" / f"{first_name}.txt"
        literal.parent.mkdir(parents=True)
        literal.write_text("MARQUEUR-LITTERAL-3017", encoding="utf-8")
        names = pipeline.markdown_stems_for_batch([str(self.first), str(literal)], str(self.case_root))

        self.assertEqual(names[str(self.first)], first_name)
        self.assertNotEqual(names[str(literal)], first_name)

    def test_canonical_name_is_pinned_for_javascript_parity(self):
        source = self.case_root / "Pièces" / "a" / "exemple.docx"
        names = pipeline.markdown_stems_for_batch([str(source)], str(self.case_root))
        self.assertEqual(names[str(source)], "exemple-f746693ae66db90e")

    def test_homonyms_get_distinct_markdown_files_with_their_own_content(self):
        sources = [str(self.first), str(self.second)]
        names = pipeline.markdown_stems_for_batch(sources, str(self.case_root))
        self.assertNotEqual(names[sources[0]], names[sources[1]])

        markdown_to_source = {}
        for source in sources:
            success, md_path, _reason = pipeline.convert_file(
                source,
                str(self.output),
                engine="markitdown",
                output_name=names[source],
            )
            self.assertTrue(success, source)
            markdown_to_source[Path(md_path)] = source

        self.assertEqual(len(markdown_to_source), 2)
        self.assertEqual(
            sorted(path.name for path in self.output.glob("*.md")),
            sorted(f"{names[source]}.md" for source in sources),
        )

        expectations = {
            str(self.first): ("MARQUEUR-ALPHA-4471", "MARQUEUR-BETA-9083"),
            str(self.second): ("MARQUEUR-BETA-9083", "MARQUEUR-ALPHA-4471"),
        }
        for md_path, source in markdown_to_source.items():
            content = md_path.read_text(encoding="utf-8")
            own_marker, other_marker = expectations[source]
            self.assertIn(own_marker, content)
            self.assertNotIn(other_marker, content)
            self.assertEqual(md_path.name, f"{names[source]}.md")


if __name__ == "__main__":
    unittest.main()
