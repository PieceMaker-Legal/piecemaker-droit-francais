from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from config.mcp_definitions import MCP_TOOLS
from tools import handlers
from tools.legifrance_client import JudilibreError


JURI = "JURITEXT000000000001"
CETAT = "CETATEXT000000000002"
JUDILIBRE = "abcdef0123456789abcdef01"


class ConsulterDecisionTests(unittest.TestCase):
    def setUp(self):
        self.client = self.enterContext(patch.object(handlers, "legifrance_client"))
        self.judilibre = self.enterContext(patch.object(handlers.recherche, "decision_judilibre"))
        self.controle = self.enterContext(patch.object(handlers, "render_controle", return_value="Contrôle fictif"))

    def read(self, identifier):
        return handlers.handle_tool_call("consulter_decision", {"text_id": identifier}, "test")

    def error(self, identifier):
        result = self.read(identifier)
        self.assertTrue(result["isError"])
        message = result["content"][0]["text"]
        self.assertRegex(message, r"^<tool-use-error>\n[^<>]+\n</tool-use-error>$")
        return message

    def test_errors(self):
        self.assertIn("text_id: must not be empty.", self.error("  "))
        self.client.get_decision_text.side_effect = RuntimeError("Erreur fictive")
        self.assertIn("Decision read failed.", self.error(JURI))

    def test_invalid_ids_do_not_call_either_source(self):
        for identifier in ("bonjour", "24-16.356", "https://example.org/" + JURI, JURI[:-1]):
            message = self.error(identifier)
            for hint in ("JURITEXT", "CETATEXT", "24 hexadecimal", "legal.Search_Jurisprudence"):
                self.assertIn(hint, message)
        self.assertIn("legal.consulter_article", self.error("LEGIARTI000000000001"))
        self.assertFalse(self.client.mock_calls)
        self.judilibre.assert_not_called()

    def test_uppercase_judilibre_id(self):
        self.judilibre.return_value = {"text": "Décision fictive"}
        result = self.read(JUDILIBRE.upper())
        self.judilibre.assert_called_once_with(self.client, JUDILIBRE)
        self.assertIn("Lien: " + handlers.recherche.LIEN_JUDILIBRE + JUDILIBRE, result["content"][0]["text"])

    def test_unknown_decisions(self):
        self.judilibre.side_effect = JudilibreError('HTTP 404 : {"error":"missing"}')
        message = self.error(JUDILIBRE)
        self.assertIn("No decision has this ID.", message)
        self.assertIn("legal.Search_Jurisprudence", message)
        self.assertNotIn("404", message)
        for text in (None, "", {}, {"texte": "  "}):
            self.client.get_decision_text.return_value = {"text": text}
            self.assertEqual(self.error(JURI), message)
        self.controle.assert_not_called()

    def test_visa_titles(self):
        self.judilibre.return_value = {"text": "Exemple", "visa": [{"title": "<b>Article 1</b>"}, {"title": "Article 2"}, {"title": "Article 1"}]}
        text = self.read(JUDILIBRE)["content"][0]["text"]
        self.assertEqual(text.count("Article 1"), 1)
        self.assertIn("VISAS:\nArticle 1\nArticle 2\n\n", text)

    def test_omitted_grounds(self):
        self.client.get_decision_text.return_value = {"text": {"texte": "Exemple MOYENS ANNEXES suite"}}
        summary = self.read(JURI)["content"][0]["text"]
        self.assertIn("Exemple ...\nAnnexed grounds omitted. Follow the link for the full decision.", summary)
        self.assertTrue(summary.endswith(f"Lien: https://www.legifrance.gouv.fr/juri/id/{JURI}\nContrôle fictif"))

    def test_long_decisions_keep_the_full_resource(self):
        body = "Exemple MOYENS ANNEXES " + "x" * 100004
        self.client.get_decision_text.return_value = {"text": {"texte": body}}
        self.judilibre.return_value = {"text": body}
        for identifier in (CETAT, JUDILIBRE):
            summary, attachment = self.read(identifier)["content"]
            self.assertIn("Read the full text in the attached MCP resource.", summary["text"])
            self.assertEqual(attachment["type"], "resource")
            self.assertEqual(attachment["resource"]["text"], body)

    def test_description(self):
        tool = next(t for t in MCP_TOOLS if t["name"] == "consulter_decision")
        self.assertIn("Read one decision", tool["description"])
        self.assertIn("legal.Search_Jurisprudence", tool["description"])
        for identifier in (JURI, CETAT, JUDILIBRE):
            self.assertIn(identifier, tool["inputSchema"]["properties"]["text_id"]["description"])
