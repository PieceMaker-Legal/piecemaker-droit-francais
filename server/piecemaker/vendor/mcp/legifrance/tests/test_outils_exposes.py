from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from config.mcp_definitions import MCP_TOOLS
from tools.handlers import TOOL_HANDLERS


class OutilsExposesTests(unittest.TestCase):
    def test_search_jurisprudence_est_le_seul_outil_de_jurisprudence(self):
        noms = [outil["name"] for outil in MCP_TOOLS]
        self.assertEqual(noms, ["Search_Jurisprudence", "Search_Code", "consulter_article", "consulter_decision", "Historique_Judiciaire", "Tracking_BODACC", "dictionnaire_juridique"])

    def test_descriptions_de_recherche(self):
        outil = next(t for t in MCP_TOOLS if t["name"] == "Search_Jurisprudence")
        for text in ["one query", "2023", "2024", "500", "newest first", "legal.consulter_decision"]:
            self.assertIn(text, outil["description"])
        params = outil["inputSchema"]["properties"]
        self.assertTrue(all(p.get("description") for p in params.values()))
        self.assertIn("1 to 100", params["page_size"]["description"])
        self.assertIn("Minimum: 1", params["page_number"]["description"])
        self.assertIn("ET", params["query"]["description"])
        self.assertIn("OU", params["query"]["description"])

    def test_search_code_description(self):
        outil = next(t for t in MCP_TOOLS if t["name"] == "Search_Code")
        for text in ["only its number", "1240", "L1234-1", "select the code", "code name", "article number",
                     "status", "dates in force", "excerpts", "link", "LEGIARTI", "legal.consulter_article"]:
            self.assertIn(text, outil["description"])
        params = outil["inputSchema"]["properties"]
        self.assertNotIn("Search_Jurisprudence", params["query"]["description"])
        for text in ["ET", "default between words", "OU", "quotes for an exact phrase", "parentheses to group",
                     "all codes", "full text", "code name"]:
            self.assertIn(text, params["query"]["description"])
        self.assertIn("today", params["date"]["description"])
        self.assertIn("Sort", params["sort"]["description"])
        self.assertEqual(params["page_size"]["description"], "Articles per page. Range: 1 to 50. Default: 10.")
        self.assertEqual(params["page_number"]["description"], "Page number. Minimum: 1. Default: 1.")

    def test_chaque_outil_expose_a_un_gestionnaire(self):
        for outil in MCP_TOOLS:
            self.assertIn(outil["name"], TOOL_HANDLERS)

    def test_tous_les_outils_sont_en_lecture_seule(self):
        for outil in MCP_TOOLS:
            self.assertTrue(outil["annotations"]["readOnlyHint"])


if __name__ == "__main__":
    unittest.main()
