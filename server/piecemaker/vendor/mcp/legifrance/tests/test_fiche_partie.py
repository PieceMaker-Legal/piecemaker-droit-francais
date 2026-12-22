import json
import os
from pathlib import Path
import sys
import unittest
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from tools import handlers
from tools.bodacc_client import BodaccClient, capital_publie


class FichePartieTests(unittest.TestCase):
    def test_capital_du_seul_siren_recherche(self):
        personne = {"numeroImmatriculation": {"numeroIdentification": "123 456 789"},
                    "capital": {"montantCapital": "750", "devise": "EUR"}}
        fields = {"listepersonnes": json.dumps({"personne": [personne]})}
        self.assertEqual(capital_publie(fields, "123456789"), "750 EUR")
        self.assertEqual(capital_publie(fields, "987654321"), "")

    def test_jugement_apres_la_premiere_page(self):
        client = BodaccClient()
        pages = [
            {"success": True, "total": 101, "annonces": [{"id": str(i)} for i in range(100)]},
            {"success": True, "total": 101, "annonces": [{"id": "101", "famille_avis": "Procédures collectives"}]},
        ]
        with mock.patch.object(client, "search_by_siren", side_effect=pages) as recherche:
            resultat = client.get_company_history("123456789")
        recherche.assert_called_with("123456789", offset=100, procedures=False)
        self.assertEqual(resultat["categories"]["procedures_collectives"][0]["id"], "101")

    @mock.patch.dict(os.environ, {"PIECEMAKER_FICHE_PARTIE": "1"})
    def test_dispositif_et_limites_sans_restreindre_la_periode(self):
        decision = {"id": "1", "titre": "Décision", "juridiction": "appel",
                    "decision": {"text": "Motifs\nPAR CES MOTIFS\nRenvoie au fond."}}
        collecte = {"resultats": [decision], "avertissements": ["Recherche partielle"]}
        with mock.patch.object(handlers.recherche, "collecter_avec_cache", return_value=collecte) as recherche:
            retour = handlers.handle_recherche_jurisprudence({"query": '"Société Exemple"'}, "test")
        self.assertFalse(recherche.call_args.args[0]["dates_par_defaut"])
        fiche = json.loads(retour["content"][0]["text"])
        self.assertEqual(fiche["avertissements"], collecte["avertissements"])
        self.assertEqual(fiche["decisions"][0]["dispositif"], ["Renvoie au fond."])
