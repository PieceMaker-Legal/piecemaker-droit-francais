from pathlib import Path
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from config.mcp_definitions import MCP_TOOLS
from tools import decision_history as history, handlers
from tools.legifrance_client import RateLimitError


ID = "JURITEXT000000000001"
DECISION = {"text": {"texte": "Décision fictive", "numeroAffaire": ["00-00.001", "00-00.002"],
                     "decisionAttaquee": {"formation": "Tribunal fictif", "date": 1609459200000}}}


class HistoryTests(unittest.TestCase):
    def setUp(self):
        self.client = Mock()
        self.client.get_decision_text.return_value = DECISION
        self.client.search_with_criteres.return_value = {"results": []}
        self.enterContext(patch.object(history, "_client_par_defaut", self.client))
        self.cache = self.enterContext(patch.object(history, "decision_cache"))
        self.cache.controle_du_jour.return_value = None

    def error(self, identifier):
        result = handlers.handle_historique_judiciaire({"text_id": identifier}, "test")
        self.assertTrue(result["isError"])
        message = result["content"][0]["text"]
        self.assertRegex(message, r"^<tool-use-error>\nHistory failed\. [^<>]+\n</tool-use-error>$")
        return message

    def test_rate_limit_stops_history_and_prevents_cache(self):
        self.client.search_with_criteres.side_effect = RateLimitError("Legifrance")
        result = history.build_decision_history({"text_id": ID}, self.client)
        self.assertEqual(len(self.client.mock_calls), 2)
        self.assertEqual(result["fil"][0]["id"], ID)
        self.assertFalse(result["citations_completes"])
        self.assertFalse(result["telemetrie"]["tronque"])
        self.assertIn("échoué", result["liens_non_resolus"][0]["motif"])
        self.assertNotIn("plafond", history.render_markdown(result))
        self.client.reset_mock()
        control = history.render_controle(ID, self.client)
        self.assertEqual(len(self.client.mock_calls), 2)
        self.assertIn("Historique: à examiner", control)
        self.assertIn("contrôle est incomplet", control)
        self.cache.memoriser_controle.assert_not_called()

    def test_citation_limit_does_not_change_control_or_prevent_cache(self):
        seed = {"text": {"texte": "Décision fictive", "numeroAffaire": ["00-00.001"],
                         "dateTexte": 1609459200000, "juridiction": "Cour d'appel de Villefictive"}}
        citing = {"text": {"texte": "Voir 00-00.001", "dateTexte": 1640995200000}}
        self.client.get_decision_text.side_effect = lambda key: seed if key == ID else citing
        self.client.search.return_value = {"results": []}
        self.client.search_with_criteres.return_value = {
            "results": [{"titles": [{"id": f"JURITEXT{i:012d}"}]} for i in range(2, 14)]
        }
        control = history.render_controle(ID)
        self.assertEqual(control.count("Citée postérieurement"), 10)
        self.assertIn("Historique: non remise en cause", control)
        self.assertNotIn("plafond", control)
        self.cache.memoriser_controle.assert_called_once_with(ID, control)

    def test_call_limit_during_citations_only(self):
        result = history.build_decision_history({"text_id": ID, "max_api_calls": 2})
        self.assertFalse(result["citations_completes"])
        self.assertFalse(result["telemetrie"]["tronque"])
        self.assertEqual(history.controle_historique(result), ("non remise en cause", []))

    def test_limits_before_appeal_search(self):
        self.client.get_decision_text.return_value = {
            "text": dict(DECISION["text"], dateTexte=1640995200000, juridiction="Cour d'appel de Villefictive")
        }
        for limit in ({"max_decisions": 1}, {"max_api_calls": 2}):
            with self.subTest(limit=limit):
                result = history.build_decision_history({"text_id": ID, **limit})
                self.client.search.assert_not_called()
                self.assertTrue(result["telemetrie"]["tronque"])
                status, lines = history.controle_historique(result)
                self.assertEqual(status, "à examiner")
                self.assertIn("plafond", lines[0])

    def test_failed_read_keeps_known_outcome(self):
        other = "JURITEXT000000000003"
        self.client.search_with_criteres.return_value = {"results": [{"titles": [{"id": other}]}]}
        self.client.get_decision_text.side_effect = [DECISION, RuntimeError("Panne fictive")]
        result = history.build_decision_history({"text_id": ID})
        self.assertFalse(result["citations_completes"])
        self.assertEqual(history.controle_historique(result)[0], "à examiner")
        result["fil"].append({"id": "JURITEXT000000000004", "solution": "Cassation"})
        result["liens"].append({"de": ID, "vers": result["fil"][-1]["id"], "relation": history.RECOURS[0]})
        self.assertEqual(history.controle_historique(result)[0], "remise en cause")

    def test_identifiers(self):
        self.assertIn("must not be empty", self.error(" "))
        for value in ("12-34.567", "LEGIARTI000000000001", ID[:-1]):
            message = self.error(value)
            self.assertIn("JURITEXT or CETATEXT followed by 12 digits", message)
            self.assertIn("legal.Search_Jurisprudence", message)
        self.assertIn('sources ["legifrance"]', self.error("abcdef" * 4))
        self.assertFalse(self.client.mock_calls)
        self.assertEqual(history.build_decision_history({"text_id": " " + ID.lower() + " "})["seed"], ID)

    def test_initial_read_errors(self):
        self.client.get_decision_text.return_value = {}
        self.assertIn("No decision has this ID", self.error(ID))
        self.client.get_decision_text.side_effect = RuntimeError("HTTP 404")
        self.assertIn("No decision has this ID", self.error(ID))
        error = RateLimitError("Legifrance")
        self.client.get_decision_text.side_effect = error
        self.assertIn(str(error), self.error(ID))
        self.client.get_decision_text.side_effect = RuntimeError("Panne fictive")
        self.assertIn("Check the service connection", self.error(ID))

    def test_contract(self):
        tool = next(t for t in MCP_TOOLS if t["name"] == "Historique_Judiciaire")
        self.assertTrue(tool["description"].startswith(
            "Get two separate lists for one decision: its procedural history from the official metadata, "
            "and the decisions that cite its case number."
        ))
        self.assertLessEqual(tool["description"].count("."), 5)
        self.assertIn("A citation is not an appeal", tool["description"])
        self.assertNotIn("pattern", tool["inputSchema"]["properties"]["text_id"])

    def test_empty_citations_and_limits(self):
        result = history.build_decision_history({"text_id": "CETATEXT000000000002"})
        text = history.render_markdown(result)
        self.assertIn("Aucune citation", text)
        self.assertIn("même jour", text)
        self.assertIn("CETAT", text)
        self.assertNotIn("Appels API", text)
        self.assertNotIn("CASSATION_DECISION_ATTAQUEE", text)
        self.assertGreater(result["telemetrie"]["appels_api"], 0)
