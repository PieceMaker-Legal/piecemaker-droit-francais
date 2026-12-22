import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from tools import handlers
from tools.legifrance_client import LegifranceClient, RateLimitError
from tools import jurisprudence_search as recherche


def decision_legifrance(rang):
    numero = f"22-{rang:02d}.{rang:03d}"
    return {
        "titles": [{"id": f"JURITEXT{rang:012d}", "title": f"Cour de cassation, civile, Chambre civile 1, 12 mars 2024, {numero}"}],
        "date": "2024-03-12",
    }


def decision_judilibre(rang, annee="22"):
    return {
        "id": f"{rang:024x}",
        "jurisdiction": "cc",
        "decision_date": "2024-03-12",
        "numbers": [f"{annee}-{rang:02d}.{rang:03d}"],
    }


class ClientSimule:
    def __init__(self, legifrance=(), judilibre=(), total_legifrance=None, total_judilibre=None):
        self.decisions_legifrance = list(legifrance)
        self.decisions_judilibre = list(judilibre)
        self.total_legifrance = len(self.decisions_legifrance) if total_legifrance is None else total_legifrance
        self.total_judilibre = len(self.decisions_judilibre) if total_judilibre is None else total_judilibre
        self.listes_legifrance = 0
        self.listes_judilibre = 0
        self.lectures = 0

    def search_with_criteres(self, page_number, page_size, **_):
        if page_size > 1:
            self.listes_legifrance += 1
        debut = (page_number - 1) * page_size
        return {"totalResultNumber": self.total_legifrance, "results": self.decisions_legifrance[debut:debut + page_size]}

    def judilibre(self, chemin, parametres):
        if chemin == "/decision":
            self.lectures += 1
            return {"text": ""}
        valeurs = dict(parametres)
        taille = int(valeurs["page_size"])
        if taille > 1:
            self.listes_judilibre += 1
        debut = int(valeurs["page"]) * taille
        return {
            "total": self.total_judilibre,
            "results": self.decisions_judilibre[debut:debut + taille],
            "next_page": debut + taille < len(self.decisions_judilibre),
        }


def plan(requete="contrat"):
    return recherche.preparer({"query": requete, "matiere": "CIVIL", "date_debut": "2020-01-01", "date_fin": "2025-01-01"})


class LimiteResultatsTests(unittest.TestCase):
    def setUp(self):
        dossier = tempfile.TemporaryDirectory()
        self.addCleanup(dossier.cleanup)
        environnement = mock.patch.dict(os.environ, {"PIECEMAKER_HOME": dossier.name})
        environnement.start()
        self.addCleanup(environnement.stop)

    def test_page_apres_la_derniere_sans_nouvelle_recherche(self):
        client = ClientSimule(legifrance=[decision_legifrance(i) for i in range(1, 37)])
        self.addCleanup(recherche.vider_cache)
        args = {"query": "contrat fictif", "matiere": ["CIVIL"], "page_number": 40, "page_size": 2}
        with mock.patch.object(handlers, "legifrance_client", client), mock.patch.object(
            recherche, "collecter_avec_cache", wraps=recherche.collecter_avec_cache
        ) as collecte:
            result = handlers.handle_recherche_jurisprudence(args, "test")
        collecte.assert_called_once()
        self.assertTrue(result["isError"])
        self.assertIn("page_number: 40 is after the last page (18). Total: 36 decisions.", result["content"][0]["text"])

    def test_aucune_decision_conseil_selon_periode_et_couverture(self):
        self.addCleanup(recherche.vider_cache)
        for options, message, conseil in [
            ({}, "No decision matches.", "Only the period shown was searched. Set date_debut"),
            ({"date_debut": "2020-01-01"}, "No decision matches.", "Use fewer or broader terms."),
            ({"sources": ["judilibre"], "juridictions": ["appel", "caa"]}, "Search incomplete.", "Set date_debut"),
            ({"date_debut": "2021-01-01"}, "Search incomplete.", "Use fewer or broader terms."),
        ]:
            client = ClientSimule()
            if options.get("date_debut") == "2021-01-01":
                client.judilibre = mock.Mock(side_effect=RateLimitError("Judilibre"))
            with self.subTest(options=options), mock.patch.object(handlers, "legifrance_client", client):
                args = {"query": "contrat fictif", "juridictions": ["appel"], **options}
                result = handlers.handle_recherche_jurisprudence(args, "test")
                self.assertFalse(result["isError"])
                text = result["content"][0]["text"]
                self.assertIn("RECHERCHE JURISPRUDENCE", text)
                self.assertIn("**Total:** 0", text)
                self.assertNotIn("**Page:**", text)
                self.assertIn(message, text)
                self.assertIn(conseil, text)
                if "⚠️" in text:
                    self.assertNotIn("No decision matches", text)

    def test_429_sans_url_ni_nouvel_appel(self):
        client = LegifranceClient()
        client.client_id = client.client_secret = "test"
        for service, method, call in [
            ("PISTE", "post", client._get_token),
            ("Legifrance", "post", lambda: client._request("/search", {})),
            ("Judilibre", "get", lambda: client.judilibre("/search", [])),
        ]:
            with self.subTest(service=service), mock.patch("requests." + method) as request:
                request.return_value.status_code = 429
                with self.assertRaises(RateLimitError) as error:
                    call()
                request.assert_called_once()
                self.assertEqual(error.exception.service, service)
                self.assertIn("Too many requests. Wait before the next call. Do not retry immediately.", str(error.exception))
                self.assertNotIn("https:", str(error.exception))
            client._get_token = mock.Mock(return_value="test")

    def test_pas_de_relance_apres_429_sur_le_texte(self):
        client = ClientSimule(judilibre=[decision_judilibre(1)])
        self.addCleanup(recherche.vider_cache)
        with mock.patch.object(handlers, "legifrance_client", client), mock.patch.object(
            recherche, "decision_judilibre", side_effect=RateLimitError("Judilibre")
        ) as lecture:
            result = handlers.handle_recherche_jurisprudence({"query": '"contrat fictif"', "matiere": ["CIVIL"]}, "test")
            lecture.assert_called_once()
            self.assertIn("HTTP 429", result["content"][0]["text"])

    def test_alternative_seulement_si_judilibre_couvre_toute_la_selection(self):
        with mock.patch.object(handlers, "legifrance_client") as client:
            client.search_with_criteres.side_effect = RateLimitError("Legifrance")
            for courts in [["appel"], ["appel", "caa"]]:
                result = handlers.handle_recherche_jurisprudence({"query": "contrat", "juridictions": courts, "sources": ["legifrance"]}, "test")
                self.assertTrue(result["isError"])
                self.assertEqual('Use sources ["judilibre"]. Tell the lawyer that Legifrance was not searched.' in result["content"][0]["text"], courts == ["appel"])

    def test_juridictions_non_couvertes_sans_appel(self):
        client = mock.Mock()
        for court in ["caa", "conseil_etat", "premiere_instance"]:
            selection = recherche.preparer({"query": "contrat", "juridictions": [court], "sources": ["judilibre"],
                                            "types_premiere_instance": ["CONSEIL_PRUDHOMMES"]})
            with self.assertRaisesRegex(recherche.RechercheInvalide, court + ".*Add legifrance"):
                recherche.collecter(selection, client)
        self.assertFalse(client.mock_calls)

    def test_entete_limite_aux_types_interroges_sur_judilibre(self):
        self.addCleanup(recherche.vider_cache)
        args = {
            "query": "contrat", "sources": ["judilibre"], "juridictions": ["premiere_instance"],
            "types_premiere_instance": ["TRIBUNAL_JUDICIAIRE", "CONSEIL_PRUDHOMMES"],
        }
        with mock.patch.object(handlers, "legifrance_client", ClientSimule()):
            result = handlers.handle_recherche_jurisprudence(args, "test")
        texte = result["content"][0]["text"]
        self.assertIn("**Première instance:** TRIBUNAL_JUDICIAIRE", texte.splitlines())
        self.assertIn("Courts not searched: CONSEIL_PRUDHOMMES", texte)

    def test_erreur_booleenne_selon_la_cause(self):
        for requete, conseil in [
            ("(contrat OU bail", "Close each parenthesis."),
            ("contrat)", "Close each parenthesis."),
            ('"contrat', "Close each quotation mark."),
            ("«contrat", "Close each quotation mark."),
            (" OU ".join(f"mot{i}" for i in range(65)), "Use at most 64 clauses."),
            ("contrat ET", "Check ET, OU, quotes and parentheses."),
        ]:
            with self.subTest(requete=requete):
                with self.assertRaises(recherche.RechercheInvalide) as erreur:
                    plan(requete)
                self.assertEqual(str(erreur.exception), f"Invalid Boolean query. {conseil}")

    def test_couverture_partielle_sans_compte_fictif(self):
        selection = recherche.preparer({"query": "contrat", "juridictions": ["appel", "caa"], "sources": ["judilibre"]})
        result = recherche.collecter(selection, ClientSimule())
        self.assertEqual([c["juridiction"] for c in result["comptes"]], ["appel"])
        self.assertIn("Courts not searched: caa", result["avertissements"][0])

    def test_echec_judilibre_au_comptage_ou_a_la_lecture(self):
        for responses in [[RateLimitError("Judilibre")], [{"total": 1}, RateLimitError("Judilibre")]]:
            client = ClientSimule()
            client.judilibre = mock.Mock(side_effect=responses)
            with self.assertRaisesRegex(recherche.RechercheInvalide, "Judilibre failed for cassation.*429"):
                recherche.collecter(dict(plan(), sources=["judilibre"]), client)
            client.judilibre = mock.Mock(side_effect=responses)
            result = recherche.collecter(plan(), client)
            self.assertIn("Legifrance answered", result["avertissements"][0])

    def test_erreurs_de_recherche_en_anglais(self):
        for args, message in [
            ({"query": " "}, "must not be empty"),
            ({"query": "contrat ET"}, "Invalid Boolean query"),
            ({}, "Specify `matiere`"),
            ({"juridictions": ["premiere_instance"]}, "Specify `types_premiere_instance`"),
            ({"matiere": ["TEST"]}, "Unknown matiere"),
            ({"date_debut": "2025-02-31"}, "valid date"),
            ({"date_debut": "2025-01-02", "date_fin": "2025-01-01"}, "must not be after"),
        ]:
            with self.subTest(args=args), self.assertRaisesRegex(recherche.RechercheInvalide, message):
                recherche.preparer({"query": "contrat", **args})

    def test_les_doublons_entre_sources_ne_comptent_pas(self):
        client = ClientSimule(
            [decision_legifrance(r) for r in range(1, 301)],
            [decision_judilibre(r) for r in range(1, 301)],
        )
        collecte = recherche.collecter(plan(), client)
        self.assertEqual(len(collecte["resultats"]), 300)
        self.assertEqual(collecte["fusionnees"], 300)
        self.assertEqual(collecte["total_avant_fusion"], 600)

    def test_une_page_judilibre_incomplete_ne_coupe_pas_la_liste(self):
        client = ClientSimule(judilibre=[decision_judilibre(r) for r in range(1, 61)])
        lire = client.judilibre

        def page_incomplete(chemin, parametres):
            reponse = lire(chemin, parametres)
            reponse["results"] = reponse["results"][:36]
            return reponse

        client.judilibre = page_incomplete
        collecte = recherche.collecter(plan(), client)
        self.assertEqual(len(collecte["resultats"]), 46)

    def test_plus_de_500_decisions_distinctes_donnent_un_avertissement_et_500_resultats(self):
        client = ClientSimule(
            [decision_legifrance(r) for r in range(1, 301)],
            [decision_judilibre(r, annee="23") for r in range(1, 301)],
        )
        collecte = recherche.collecter(plan('"clause pénale"'), client)
        self.assertEqual(len(collecte["resultats"]), 500)
        self.assertLessEqual(client.lectures, 500)
        self.assertIn("600 matches before the merge", collecte["avertissements"][0])

    def test_avertissement_avant_fusion_et_verification(self):
        client = ClientSimule(
            [decision_legifrance(r) for r in range(1, 500)],
            [decision_judilibre(1), decision_judilibre(2, "23"), decision_judilibre(3, "23")],
        )
        with mock.patch.object(recherche, "decision_judilibre", return_value={"text": "Autre texte"}):
            collecte = recherche.collecter(plan('"clause pénale"'), client)
        self.assertEqual(collecte["fusionnees"], 1)
        self.assertEqual(collecte["ecartees"], 2)
        self.assertEqual(len(collecte["resultats"]), 498)
        self.assertEqual(collecte["avertissements"], [
            "The sources returned 502 matches before the merge, more than 500. "
            "The tool kept only the 500 best-ranked decisions before the exact-phrase check. "
            "The list is incomplete. Narrow the query."
        ])

    def test_extraits_judilibre_uniques_dans_l_ordre(self):
        extraits = ["<em>contrat</em>", " <em>contrat</em> ", "<em>contrat</em>", "suite", "fin", "autre"]
        self.assertEqual(handlers._analyse_judilibre({}, {"highlights": {"text": extraits}}),
                         ("Extraits", "**contrat** […] suite […] fin"))

    def test_les_decisions_gardees_sont_les_mieux_classees(self):
        client = ClientSimule(
            [decision_legifrance(r) for r in range(1, 301)],
            [decision_judilibre(r, annee="23") for r in range(1, 301)],
        )
        rangs = [r["rang"] for r in recherche.collecter(plan(), client)["resultats"]]
        self.assertEqual(max(rangs), 250)

    def test_legifrance_au_dela_de_500_est_liste_avec_un_avertissement(self):
        client = ClientSimule([decision_legifrance(r) for r in range(1, 601)], total_judilibre=0)
        collecte = recherche.collecter(plan(), client)
        self.assertEqual(len(collecte["resultats"]), 500)
        self.assertEqual(len(collecte["avertissements"]), 1)

    def test_judilibre_au_dela_du_plafond_est_liste_avec_un_avertissement(self):
        client = ClientSimule(judilibre=[decision_judilibre(r) for r in range(1, 1201)])
        collecte = recherche.collecter(plan(), client)
        self.assertEqual(len(collecte["resultats"]), 500)
        self.assertLessEqual(client.listes_judilibre, recherche.PLAFOND_JUDILIBRE // recherche.JUDILIBRE_PAGE)
        self.assertEqual(len(collecte["avertissements"]), 1)

    def test_le_corpus_reste_refuse_sans_liste_au_dela_de_500(self):
        client = ClientSimule(total_legifrance=501, total_judilibre=0)
        with self.assertRaises(recherche.RechercheTropLarge):
            recherche.collecter(plan(), client, refuser_si_trop_large=True)
        self.assertEqual(client.listes_legifrance, 0)

    def test_search_code_erreurs(self):
        refus = RateLimitError("Legifrance")
        with mock.patch.object(handlers.legifrance_client, "search_with_criteres", side_effect=refus) as appel:
            for args, message in [
                ({"query": " "}, "query: must not be empty."),
                ({"query": "bail", "date": "2025-02-29"}, "`date` must be a valid date in YYYY-MM-DD format. Received: 2025-02-29."),
                ({"query": "(bail"}, "Invalid Boolean query. Close each parenthesis."),
                ({"query": '"bail'}, "Invalid Boolean query. Close each quotation mark."),
                ({"query": "bail ET"}, "Invalid Boolean query. Check ET, OU, quotes and parentheses."),
                ({"query": "bail"}, f"Code search failed. {refus}"),
            ]:
                with self.subTest(args=args):
                    reponse = handlers.handle_tool_call("Search_Code", args, "local")
                    self.assertTrue(reponse["isError"])
                    self.assertEqual(reponse["content"][0]["text"], f"<tool-use-error>\n{message}\n</tool-use-error>")
            appel.assert_called_once()

    def test_search_code_numero_seul(self):
        for query, numero in [("1240", "1240"), ("article 1240", "1240"), ("art. 1-2", "1-2"),
                              ("Article L. 5", "L5"), ("art. R123-4", "R123-4"), ("D1", "D1"), ("C. 12", "C12")]:
            with self.subTest(query=query):
                _, mode, criteres, champ = handlers.parse_code_query(query)
                self.assertEqual((mode, champ, criteres[0]["valeur"]), ("EXACTE", "NUM_ARTICLE", numero))
        for query in ["752 code de procédure civile", "L. 123-4 ET bail", '"1240"', "1 OU 2"]:
            self.assertEqual(handlers.parse_code_query(query)[3], "ALL")

    def test_search_code_page_hors_limites(self):
        args = {"query": "bail", "page_size": 2, "page_number": 40}
        resultat = {"titles": [{"title": "Code fictif"}]}
        with mock.patch.object(handlers.legifrance_client, "search_with_criteres") as appel:
            appel.return_value = {"totalResultNumber": 35, "results": [resultat]}
            reponse = handlers.handle_search_code(args, "local")
            self.assertFalse(reponse["isError"])
            self.assertIn("Code fictif", reponse["content"][0]["text"])

            appel.return_value = {"totalResultNumber": 35, "results": []}
            page_vide = handlers.handle_search_code(dict(args, page_number=18), "local")
            self.assertFalse(page_vide["isError"])
            self.assertIn("**Total:** 35 résultats", page_vide["content"][0]["text"])
            self.assertIn("**Affichés:** 0", page_vide["content"][0]["text"])

            reponse = handlers.handle_search_code(args, "local")
        self.assertTrue(reponse["isError"])
        self.assertEqual(reponse["content"][0]["text"], "<tool-use-error>\npage_number: 40 is after the last page (18). Total: 35 articles.\n</tool-use-error>")

    def test_search_code_sans_resultat(self):
        with mock.patch.object(handlers, "legifrance_client", ClientSimule()):
            reponse = handlers.handle_search_code({"query": "bail", "date": "2024-01-02"}, "local")
        self.assertFalse(reponse["isError"])
        self.assertIn("No article matches in the version in force on 2024-01-02. Use fewer terms or another date.", reponse["content"][0]["text"])

    def test_search_code_au_dela_de_500_rend_un_avertissement(self):
        reponse_api = {"totalResultNumber": 501, "results": []}
        with mock.patch.object(handlers.legifrance_client, "search_with_criteres", return_value=reponse_api):
            reponse = handlers.handle_search_code({"query": "contrat"}, "local")
        self.assertFalse(reponse["isError"])
        self.assertIn("More than 500 articles match. Add terms to narrow the search.", reponse["content"][0]["text"])


if __name__ == "__main__":
    unittest.main()
