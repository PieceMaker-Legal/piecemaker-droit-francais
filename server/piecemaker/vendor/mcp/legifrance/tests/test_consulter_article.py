from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from config.mcp_definitions import MCP_TOOLS
from tools import handlers


ARTICLE = "LEGIARTI000000000001"


class ConsulterArticleTests(unittest.TestCase):
    def setUp(self):
        self.client = self.enterContext(patch.object(handlers, "legifrance_client"))

    def read(self, identifier=ARTICLE, error=False):
        result = handlers.handle_tool_call("consulter_article", {"article_id": identifier}, "test")
        self.assertEqual(result["isError"], error)
        text = result["content"][0]["text"]
        if error:
            self.assertRegex(text, r"^<tool-use-error>\n[^<>]+\n</tool-use-error>$")
        return text

    def test_invalid_ids(self):
        self.assertIn("must not be empty", self.read(" ", error=True))
        for identifier in ("1240", ARTICLE[:-1], ARTICLE + "1"):
            message = self.read(identifier, error=True)
            for hint in ("LEGIARTI followed by 12 digits", "legal.Search_Code", "article number"):
                self.assertIn(hint, message)
            self.assertNotIn("legal.consulter_decision", message)
        for identifier in ("JURITEXT000000000001", "CETATEXT000000000001"):
            message = self.read(identifier, error=True)
            self.assertIn("This is a decision ID. Use legal.consulter_decision.", message)
            self.assertNotIn("legal.Search_Code", message)
        self.client.get_article.assert_not_called()

    def test_lowercase_id(self):
        self.client.get_article.return_value = {"article": {"num": "1"}}
        self.assertIn(f"Identifiant: {ARTICLE}", self.read(ARTICLE.lower()))
        self.client.get_article.assert_called_once_with(ARTICLE)

    def test_null_metadata(self):
        for context in (None, {"titreTxt": None}):
            self.client.get_article.return_value = {"article": {"context": context, "num": None}}
            self.assertTrue(self.read().startswith("**Article**\n\nValidité:"))

    def test_read_failure(self):
        self.client.get_article.side_effect = RuntimeError("Erreur fictive")
        self.assertIn("Article read failed.", self.read(error=True))

    def test_missing_article(self):
        for result in (None, {}, {"article": None}, {"article": {}}):
            self.client.get_article.return_value = result
            self.assertIn("No article has this ID. Use legal.Search_Code", self.read(error=True))

    def test_missing_text(self):
        article = {"num": "1", "texte": None, "texteHtml": "<p>Un &amp; deux</p>"}
        self.client.get_article.return_value = {"article": article}
        self.assertTrue(self.read().endswith("\n\nUn & deux"))
        del article["texteHtml"]
        self.assertTrue(self.read().endswith("\n\n_Texte non disponible_"))
        self.assertNotIn("État:", self.read())

    def test_status_preserves_validity_and_source(self):
        for status in ("VIGUEUR", "ABROGE", "VIGUEUR_DIFF"):
            self.client.get_article.return_value = {"article": {
                "num": "1", "etat": status, "dateDebut": 2209032000000, "texte": "Texte fictif."
            }}
            self.assertEqual(self.read(), (
                f"**1**\n\nÉtat: {status}\nValidité: 2040-01-01 → en vigueur\nIdentifiant: {ARTICLE}\n"
                f"Lien: https://www.legifrance.gouv.fr/codes/article_lc/{ARTICLE}\n\nTexte fictif."
            ))

    def test_descriptions(self):
        tool = next(item for item in MCP_TOOLS if item["name"] == "consulter_article")
        for hint in ("one version", "text", "dates in force", "link", "legal.Search_Code again with that date"):
            self.assertIn(hint, tool["description"])
        self.assertIn("legal.Search_Code", tool["inputSchema"]["properties"]["article_id"]["description"])
