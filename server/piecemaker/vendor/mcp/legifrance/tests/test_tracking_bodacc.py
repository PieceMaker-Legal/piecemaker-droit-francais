import json
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock, patch

import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from config.mcp_definitions import MCP_TOOLS
from tools.handlers import handle_tracking_bodacc


PROCEDURES = "procedures_collectives"
MODES = ("complet", "historique", PROCEDURES)


def notice(i, famille="Procédures collectives", jugement=None):
    return {"record": {"fields": {
        "id": str(i), "familleavis_lib": famille, "dateparution": f"2025-01-{i % 28 + 1:02}",
        "commercant": "Société Exemple SAS", "tribunal": "Tribunal Exemple",
        "jugement": jugement, "url_complete": f"https://example.org/avis/{i}",
    }}}


def page(records, total=None):
    response = Mock()
    response.json.return_value = {"records": records, "total_count": len(records) if total is None else total}
    return response


def call(mode, siren="123456789"):
    return handle_tracking_bodacc({"type_recherche": mode, "siren": siren}, "test")["content"]


class TrackingBodaccTests(unittest.TestCase):
    def setUp(self):
        patcher = patch("tools.bodacc_client.requests.get")
        self.get = patcher.start()
        self.addCleanup(patcher.stop)

    def test_contract(self):
        tool = next(item for item in MCP_TOOLS if item["name"] == "Tracking_BODACC")
        self.assertIn("since 2008", tool["description"])
        self.assertIn("current status", tool["description"])
        self.assertIn("Some notices have no SIREN. This tool cannot find them.", tool["description"])
        params = tool["inputSchema"]["properties"]
        self.assertEqual(params["siren"]["minLength"], 1)
        self.assertIn("Spaces", params["siren"]["description"])
        description = params["type_recherche"]["description"]
        self.assertIn("complet or historique for all notices", description)
        self.assertIn("number of notices for each family", tool["description"])
        self.assertIn("insolvency, conciliation, professional recovery and removal notices", tool["description"])
        self.assertIn("5 most recent notices", tool["description"])
        self.assertIn("attached JSON contains all notices", tool["description"])
        self.assertNotIn("alert", (tool["description"] + description).lower())
        self.assertIn("does not include conciliation, professional recovery or removal notices", description)
        self.assertIn("procedures_collectives for insolvency notices only", description)

    def test_invalid_siren(self):
        invalid = "siren must be exactly 9 digits, without letters or symbols."
        for mode in MODES:
            for siren, message in [
                ("", "Invalid arguments. siren: must not be empty."),
                ("abc", invalid), ("abc123456789", invalid), ("123456789a", invalid),
                ("123-456789", invalid), ("12345678", invalid),
                ("12345678900001", "SIRET. Use its first 9 digits"), ("000000000", "placeholder"),
            ]:
                with self.subTest(mode=mode, siren=siren):
                    self.assertIn(message, call(mode, siren)[0]["text"])
        self.get.assert_not_called()

    def test_exact_query(self):
        self.get.return_value = page([])
        for mode in MODES:
            content = call(mode, "123 456\u00a0789")
            where = "registre='123456789'"
            if mode == PROCEDURES:
                where += " AND familleavis_lib='Procédures collectives'"
            self.assertEqual(self.get.call_args.kwargs["params"]["where"], where)
            self.assertEqual(json.loads(content[1]["resource"]["text"])["siren"], "123456789")

    def test_families(self):
        families = ["Annonces diverses", "Créations", "Dépôts des comptes", "Immatriculations",
                    "Modifications diverses", "Procédures collectives", "Procédures de conciliation",
                    "Procédures de rétablissement professionnel", "Radiations", "Ventes et cessions"]
        self.get.return_value = page([notice(i, name) for i, name in enumerate(families)])
        content = call("historique")
        self.assertEqual(content, call("complet"))
        result = json.loads(content[1]["resource"]["text"])
        self.assertEqual([len(items) for items in result["categories"].values()], [1] * 10)
        self.assertEqual(result["categories"][PROCEDURES][0]["id"], "5")
        self.assertEqual(len(result["alertes"]), 4)
        for family in families[5:9]:
            self.assertIn(family, content[0]["text"])

        self.assertIn("Dernière annonce :  \n2025-01-10 – Ventes et cessions", content[0]["text"])
        self.assertEqual(content[0]["text"].count("https://"), 5)

    def test_history_without_alerts(self):
        records = [notice(i, "Dépôts des comptes" if i < 4 else "Modifications diverses") for i in range(7)]
        self.get.return_value = page(records)
        for mode in ("complet", "historique"):
            content = call(mode)
            text = content[0]["text"]
            lines = [line.strip() for line in text.splitlines()]
            self.assertEqual(lines[2], "Répartition : Dépôts des comptes 4, Modifications diverses 3")
            start = lines.index("Dernières annonces :") + 1
            self.assertEqual([line.split("/")[-1] for line in lines[start:start + 5]], ["6", "5", "4", "3", "2"])
            self.assertEqual(lines[start + 5], "Annonces non affichées : 2 (examinées, présentes dans les données JSON jointes)")
            self.assertIn("sans SIREN", text)
            self.assertNotIn("Une annonce ancienne", text)
            result = json.loads(content[1]["resource"]["text"])
            self.assertEqual([item["id"] for item in result["categories"]["depots_comptes"]], ["0", "1", "2", "3"])

    def test_all_pages(self):
        self.get.side_effect = [page([notice(i) for i in range(100)], 101), page([notice(100)], 101)]
        content = call(PROCEDURES)
        self.assertEqual(self.get.call_args.kwargs["params"]["offset"], 100)
        self.assertIn("101 procédure(s) collective(s)", content[0]["text"])
        self.assertNotIn("Total annonces BODACC", content[0]["text"])
        self.assertNotIn("Répartition", content[0]["text"])
        self.assertNotIn("Dernière", content[0]["text"])
        self.assertEqual(len(json.loads(content[1]["resource"]["text"])["categories"][PROCEDURES]), 101)

    def test_recent_notices(self):
        judgment = json.dumps({"nature": "Liquidation judiciaire", "date": "2025-01-15"})
        self.get.return_value = page([notice(i) for i in range(19)] + [
            notice(19, "Radiations", "invalide"), notice(20, jugement=judgment)])
        text = call("complet")[0]["text"]
        lines = [line for line in text.splitlines() if "https://" in line]
        self.assertEqual(len(lines), 20)
        self.assertNotIn("Dernière annonce :", text)
        self.assertIn("2025-01-21 – Procédures collectives – Liquidation judiciaire – 2025-01-15 – Tribunal Exemple – https://example.org/avis/20", lines[0])
        self.assertIn("Radiations", lines[1])
        self.assertIn("Annonces non affichées : 1 (examinées, présentes dans les données JSON jointes)", text)
        self.assertIn("état actuel", text)
        self.assertNotIn("sans SIREN", text)

    def test_notice_type_with_judgment(self):
        for kind in ("Avis initial", "Avis rectificatif", "Avis d’annulation"):
            record = notice(1, jugement=json.dumps({"nature": "Liquidation judiciaire"}))
            record["record"]["fields"]["typeavis_lib"] = kind
            self.get.return_value = page([record])
            line = next(line for line in call(PROCEDURES)[0]["text"].splitlines() if "https://" in line)
            self.assertIn("Liquidation judiciaire", line)
            self.assertEqual(kind in line, kind != "Avis initial")

    def test_no_notices(self):
        for mode, records, message in [
            ("complet", [], "Aucune annonce au BODACC pour ce SIREN. Vérifiez le numéro."),
            (PROCEDURES, [], "Aucune annonce de procédure collective"),
            ("historique", [notice(1, "Créations")], "ou de radiation trouvée"),
        ]:
            self.get.return_value = page(records)
            text = call(mode)[0]["text"]
            self.assertIn(message, text)
            self.assertEqual("Répartition" in text, bool(records))
            self.assertEqual("Dernières annonces :" in text, bool(records))
            self.assertNotIn("Annonces non affichées", text)
            self.assertIn("Certaines annonces sont publiées sans SIREN : cette recherche ne les trouve pas.", text)
            self.assertNotIn("Une annonce ancienne", text)

    def test_failure_on_second_page(self):
        for failure, message in [(requests.Timeout("secret"), "in time"),
                                 (requests.HTTPError("secret", response=Mock(status_code=429)), "HTTP 429"),
                                 (requests.HTTPError("secret", response=Mock(status_code=503)), "HTTP 503"),
                                 (page([], 101), "incomplete")]:
            self.get.side_effect = [page([notice(i) for i in range(100)], 101), failure]
            result = handle_tracking_bodacc({"siren": "123456789", "type_recherche": PROCEDURES}, "test")
            self.assertTrue(result["isError"])
            self.assertEqual(len(result["content"]), 1)
            text = result["content"][0]["text"]
            self.assertIn("<tool-use-error>", text)
            self.assertIn(message, text)
            self.assertNotIn("secret", text)
