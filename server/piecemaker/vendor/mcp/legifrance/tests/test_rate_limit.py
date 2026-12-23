import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
import sys
import unittest
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from tools import legifrance_client as module
from tools import rate_limit
from tools.legifrance_client import LegifranceClient, RateLimitError

SOIR = datetime(2026, 12, 22, 18, 0, 0, tzinfo=timezone.utc)
MINUIT = datetime(2026, 12, 23, tzinfo=timezone.utc)


def reponse(statut=429, limites=None, texte="", **entetes):
    if limites is not None:
        entetes["x-rate-limit"] = json.dumps(
            [{"window": fenetre, "type": "throttle", "remaining": reste} for fenetre, reste in limites]
        )
    resultat = mock.Mock(status_code=statut, ok=statut < 400, headers=entetes, text=texte)
    resultat.json.return_value = {"results": []}
    return resultat


class RefusTest(unittest.TestCase):
    def setUp(self):
        self.heure = SOIR
        for cible in (rate_limit, module):
            correctif = mock.patch.object(cible, "maintenant", side_effect=lambda: self.heure)
            correctif.start()
            self.addCleanup(correctif.stop)
        sommeil = mock.patch.object(module.time, "sleep", side_effect=self.avancer)
        self.sommeil = sommeil.start()
        self.addCleanup(sommeil.stop)
        self.client = LegifranceClient()
        self.client._get_token = mock.Mock(return_value="test")

    def avancer(self, secondes):
        self.heure += timedelta(seconds=secondes)

    def chercher(self):
        return self.client._request("/search", {})

    def test_quota_journalier_donne_la_raison_et_l_heure(self):
        erreur = RateLimitError("Legifrance", reponse(limites=[(0, 39), (21600, 499999), (21600, 0), (0, 19)]))
        self.assertEqual(erreur.reprise, MINUIT)
        self.assertIn("HTTP 429", str(erreur))
        self.assertIn("the request quota is used up", str(erreur))
        self.assertIn(rate_limit.heure_locale(MINUIT), str(erreur))

    def test_retry_after_en_secondes_et_en_date(self):
        for valeur in ("3600", "Tue, 22 Dec 2026 19:00:00 GMT"):
            erreur = RateLimitError("Judilibre", reponse(**{"Retry-After": valeur}))
            self.assertEqual(erreur.reprise, SOIR + timedelta(hours=1))

    def test_bodacc_lit_le_quota_epuise(self):
        erreur = RateLimitError("BODACC", reponse(**{
            "X-RateLimit-Remaining": "0", "X-RateLimit-Reset": "2026-12-23 00:00:00+00:00",
            "X-RateLimit-dataset-Remaining": "12", "X-RateLimit-dataset-Reset": "2026-12-25 00:00:00+00:00",
        }))
        self.assertEqual(erreur.reprise, MINUIT)

    def test_entetes_illisibles_n_inventent_pas_d_heure(self):
        for entete in ("", "[]", "null", "{}", "[1]", '[{"window": 60, "remaining": 5}]', "illisible"):
            erreur = RateLimitError("BODACC", reponse(**{"x-rate-limit": entete, "Retry-After": "bientôt"}))
            self.assertIsNone(erreur.reprise)
            self.assertIn("The service gave no resume time.", str(erreur))
            self.assertNotIn("calls resume at", str(erreur))

    def test_sans_information_l_heure_reste_conditionnelle(self):
        erreur = RateLimitError("Legifrance", reponse(texte='{"error": "Quota https://exemple.test/x"}'))
        self.assertIn("If its daily quota is used up, calls resume at " + rate_limit.heure_locale(MINUIT), str(erreur))
        self.assertIn("Quota [URL]", str(erreur))
        self.assertNotIn("Service message", str(RateLimitError("Legifrance", reponse(texte="<html>refus</html>"))))

    def test_limite_par_seconde_reprise_automatique_une_fois(self):
        with mock.patch("requests.post", side_effect=[reponse(limites=[(0, 0)]), reponse(200)]) as envoi:
            self.assertEqual(self.chercher(), {"results": []})
        self.assertEqual(envoi.call_count, 2)
        self.sommeil.assert_called_once_with(1.0)
        with mock.patch("requests.post", return_value=reponse(limites=[(0, 0)])) as envoi:
            with self.assertRaisesRegex(RateLimitError, "too many calls in one second"):
                self.chercher()
        self.assertEqual(envoi.call_count, 2)

    def test_pause_locale_puis_nouvel_essai(self):
        with mock.patch("requests.post", return_value=reponse(limites=[(21600, 0)])) as envoi:
            for _ in range(3):
                with self.assertRaisesRegex(RateLimitError, "quota is used up"):
                    self.chercher()
            envoi.assert_called_once()
            with mock.patch("requests.get", return_value=reponse(200)) as judilibre:
                self.client.judilibre("/search", [])
            judilibre.assert_called_once()
            self.avancer(15 * 60)
            envoi.return_value = reponse(200)
            self.assertEqual(self.chercher(), {"results": []})
        self.assertEqual(self.client.refus, {})


if __name__ == "__main__":
    unittest.main()
