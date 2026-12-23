import io
import json
import os
from pathlib import Path
import stat
import sys
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

with mock.patch("dotenv.load_dotenv"):
    import mcp_stdio_server as serveur
from tools import connexion_piste as connexion
from tools.legifrance_client import legifrance_client

CLIENT_ID = "identifiant-fictif"
SECRET = "secret-fictif"


class ConnexionTests(unittest.TestCase):
    def setUp(self):
        dossier = tempfile.TemporaryDirectory()
        self.addCleanup(dossier.cleanup)
        self.fichier = Path(dossier.name) / "sous-dossier" / "credentials"
        env = mock.patch.dict(os.environ, {"LEGIFRANCE_ENV_FILE": str(self.fichier)})
        env.start()
        self.addCleanup(env.stop)
        for attribut, valeur in (("client_id", None), ("client_secret", None), ("access_token", "ancien")):
            patch = mock.patch.object(legifrance_client, attribut, valeur)
            patch.start()
            self.addCleanup(patch.stop)
        connexion._client_id = None

    def verifier_message(self, reponse):
        texte = reponse["content"][0]["text"]
        self.assertNotIn(CLIENT_ID, texte)
        self.assertNotIn(SECRET, texte)
        for balise in ("<tool-use-error>", "</tool-use-error>"):
            self.assertEqual(texte.count(balise), int(reponse["isError"]))
        return texte

    def appeler(self, etape, presse_papiers):
        with mock.patch.object(connexion, "lire_presse_papiers", return_value=presse_papiers), \
                mock.patch.object(connexion, "valider", return_value=None) as valider:
            reponse = connexion.handle_connexion({"etape": etape}, "local")
            self.verifier_message(reponse)
            return reponse, valider

    def outils(self):
        return [outil["name"] for outil in serveur.handle_tools_list({})["tools"]]

    def test_sans_cles_seul_l_outil_connexion_est_expose(self):
        self.assertEqual(self.outils(), ["connexion"])
        self.assertIn("connexion", serveur.handle_initialize({})["instructions"])

    def test_avec_cles_l_outil_connexion_n_est_plus_expose(self):
        legifrance_client.client_id, legifrance_client.client_secret = CLIENT_ID, SECRET
        self.assertNotIn("connexion", self.outils())
        self.assertIn("Search_Jurisprudence", self.outils())

    def test_la_connexion_enregistre_en_0600_sans_renvoyer_les_valeurs(self):
        premiere, _ = self.appeler("client_id", CLIENT_ID)
        seconde, valider = self.appeler("client_secret", SECRET)
        valider.assert_called_once_with(CLIENT_ID, SECRET)
        self.assertFalse(seconde["isError"])
        self.assertFalse(premiere["isError"])
        contenu = self.fichier.read_text(encoding="utf-8")
        self.assertIn(f"LEGIFRANCE_CLIENT_ID={CLIENT_ID}\n", contenu)
        self.assertIn(f"LEGIFRANCE_CLIENT_SECRET={SECRET}\n", contenu)
        self.assertIn("LEGIFRANCE_ENV=production\n", contenu)
        self.assertEqual(stat.S_IMODE(self.fichier.stat().st_mode), 0o600)
        self.assertEqual(legifrance_client.client_secret, SECRET)
        self.assertIsNone(legifrance_client.access_token)
        self.assertNotIn("connexion", self.outils())

    def test_les_autres_lignes_du_fichier_sont_conservees(self):
        self.fichier.parent.mkdir()
        self.fichier.write_text("# note\nAUTRE=valeur\nLEGIFRANCE_CLIENT_ID=ancien\n", encoding="utf-8")
        connexion.enregistrer(CLIENT_ID, SECRET)
        contenu = self.fichier.read_text(encoding="utf-8")
        self.assertIn("# note\n", contenu)
        self.assertIn("AUTRE=valeur\n", contenu)
        self.assertNotIn("ancien", contenu)

    def erreur_http(self, token=200, legifrance=200, judilibre=200):
        self.appeler("client_id", CLIENT_ID)
        jeton = mock.Mock(status_code=token, ok=token < 400)
        jeton.json.return_value = {"access_token": "jeton-fictif"}
        recherche = mock.Mock(status_code=legifrance, ok=legifrance < 400)
        sante = mock.Mock(status_code=judilibre, ok=judilibre < 400)
        with mock.patch.object(connexion, "lire_presse_papiers", return_value=SECRET), \
                mock.patch.object(connexion.requests, "post", side_effect=[jeton, recherche]), \
                mock.patch.object(connexion.requests, "get", return_value=sante):
            reponse = connexion.handle_connexion({"etape": "client_secret"}, "local")
        self.assertTrue(reponse["isError"])
        self.assertFalse(self.fichier.exists())
        self.assertEqual(self.outils(), ["connexion"])
        return self.verifier_message(reponse)

    def test_refus_piste_recommence_avec_client_id(self):
        for statut in (400, 401, 403):
            texte = self.erreur_http(token=statut)
            self.assertIn("PISTE rejected", texte)
            self.assertIn("both the Client ID and the Client Secret again", texte)
            self.assertIn("PRODUCTION", texte)
            self.assertIn("etape=client_id", texte)

    def test_piste_indisponible_ne_rejette_pas_les_identifiants(self):
        for statut in (429, 503):
            texte = self.erreur_http(token=statut)
            self.assertIn(f"HTTP {statut}", texte)
            self.assertIn("credentials were not checked", texte)
            self.assertIn("try again later with etape=client_secret", texte)

    def test_acces_legifrance_refuse(self):
        for statut in (401, 403):
            texte = self.erreur_http(legifrance=statut)
            self.assertIn(f"cannot access Légifrance (HTTP {statut})", texte)
            self.assertIn("etape=client_secret", texte)

    def test_erreur_api_sans_refus_acces(self):
        for service, statut, param in (("Légifrance", 429, "legifrance"), ("JUDILIBRE", 503, "judilibre")):
            texte = self.erreur_http(**{param: statut})
            self.assertIn(service, texte)
            self.assertIn(f"HTTP {statut}", texte)
            self.assertNotIn("cannot access", texte)
            self.assertIn("try again later with etape=client_secret", texte)

    def test_echec_enregistrement_supprime_le_temporaire(self):
        self.appeler("client_id", CLIENT_ID)
        with mock.patch.object(os, "replace", side_effect=OSError(CLIENT_ID + SECRET)):
            reponse, _ = self.appeler("client_secret", SECRET)
        self.assertTrue(reponse["isError"])
        self.assertIn("Cannot save", reponse["content"][0]["text"])
        self.assertEqual(list(self.fichier.parent.iterdir()), [])
        self.assertFalse(connexion.connecte())

    def test_etape_invalide(self):
        reponse, _ = self.appeler("invalide", None)
        self.assertTrue(reponse["isError"])
        self.assertEqual(reponse["content"][0]["text"],
                         "<tool-use-error>\nInvalid arguments. etape: must be one of: client_id, client_secret.\n</tool-use-error>")

    def test_instructions_apres_connexion(self):
        legifrance_client.client_id, legifrance_client.client_secret = CLIENT_ID, SECRET
        texte = serveur.handle_initialize({})["instructions"]
        for regle in ("one query", "user's own terms", "legal definition", "résiliation", "annulation",
                      '"société anonyme" ET "révocation" ET ("dirigeant" OU "mandataire social")',
                      "applicable version", "500 results", "narrow the query", "ask for clarification"):
            self.assertIn(regle, texte)

    def test_erreurs_de_routage(self):
        from tools.handlers import TOOL_HANDLERS, handle_tool_call

        inconnu = handle_tool_call("inconnu", {}, "local")
        self.assertTrue(inconnu["isError"])
        self.assertEqual(self.verifier_message(inconnu), "<tool-use-error>\nUnknown tool 'inconnu'.\n</tool-use-error>")
        erreur = "<tool-use-error>\nService unavailable.\n</tool-use-error>"
        classe = "<tool-use-error>\nThe tool call failed. RuntimeError\n</tool-use-error>"
        for outil, cause, attendu in [
            ("Search_Code", "Service unavailable.", "<tool-use-error>\nThe tool call failed. Service unavailable.\n</tool-use-error>"),
            ("Search_Code", "", classe),
            ("Search_Code", erreur, erreur),
            ("connexion", SECRET, classe),
            ("connexion", f"<tool-use-error>\n{SECRET}\n</tool-use-error>", classe),
        ]:
            with mock.patch.dict(TOOL_HANDLERS, {outil: mock.Mock(side_effect=RuntimeError(cause))}):
                reponse = handle_tool_call(outil, {}, "local")
            self.assertTrue(reponse["isError"])
            self.assertEqual(self.verifier_message(reponse), attendu)

    def test_deja_connecte_sans_erreur(self):
        legifrance_client.client_id, legifrance_client.client_secret = CLIENT_ID, SECRET
        reponse, _ = self.appeler("client_id", None)
        self.assertFalse(reponse["isError"])
        self.assertIn("already connected", reponse["content"][0]["text"])

    def test_guidage_connexion(self):
        description = serveur.handle_tools_list({})["tools"][0]["description"]
        for texte in ("user's language", "one step at a time", "Never ask", "APP_SANDBOX does not work",
                      "« Identifiants Oauth »", "« Consulter le secret »"):
            self.assertIn(texte, description)
        self.assertIn("Leave « Code de l'organisation » empty.", description)
        self.assertIn("PISTE then assigns the account to the « Universelle » organization.", description)
        self.assertLess(description.index("etape=client_id"), description.index("etape=client_secret"))

    def test_le_secret_sans_client_id_est_refuse(self):
        reponse, valider = self.appeler("client_secret", SECRET)
        self.assertTrue(reponse["isError"])
        valider.assert_not_called()

    def test_le_client_id_recopie_comme_secret_est_refuse(self):
        self.appeler("client_id", CLIENT_ID)
        reponse, valider = self.appeler("client_secret", CLIENT_ID)
        self.assertTrue(reponse["isError"])
        valider.assert_not_called()

    def test_un_presse_papiers_qui_n_est_pas_un_identifiant_est_refuse(self):
        for contenu in ("", "un texte avec des espaces", "x" * 201):
            reponse, _ = self.appeler("client_id", contenu)
            self.assertTrue(reponse["isError"])
        self.assertIsNone(connexion._client_id)

    def test_un_presse_papiers_inaccessible_indique_le_fichier(self):
        reponse, _ = self.appeler("client_id", None)
        self.assertTrue(reponse["isError"])
        self.assertIn(str(self.fichier), reponse["content"][0]["text"])

    def test_le_serveur_notifie_le_changement_apres_la_reponse(self):
        self.appeler("client_id", CLIENT_ID)
        requete = {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "tools/call",
            "params": {"name": "connexion", "arguments": {"etape": "client_secret"}},
        }
        sortie = io.StringIO()
        with mock.patch.object(connexion, "lire_presse_papiers", return_value=SECRET), \
                mock.patch.object(connexion, "valider", return_value=None), \
                mock.patch.object(sys, "stdin", io.StringIO(json.dumps(requete) + "\n")), \
                mock.patch.object(sys, "stdout", sortie):
            serveur.main()
        lignes = [json.loads(ligne) for ligne in sortie.getvalue().splitlines()]
        self.assertEqual(lignes[0]["id"], 1)
        self.assertEqual(lignes[1]["method"], "notifications/tools/list_changed")


if __name__ == "__main__":
    unittest.main()
