from pathlib import Path
import sys
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

with patch("dotenv.load_dotenv"):
    from tools import handlers, justice_lexicon as lexicon


class JusticeMaintenanceTests(unittest.TestCase):
    def test_maintenance_is_reported_without_parsing_a_definition(self):
        session = SimpleNamespace(get=lambda *args, **kwargs: SimpleNamespace(text="<title>Site en cours de maintenance | Justice.fr</title>", raise_for_status=lambda: None))
        client = lexicon.JusticeLexiconClient(session=session)
        with self.assertRaisesRegex(lexicon.JusticeLexiconError, "under maintenance"):
            client.lookup("exemple")

    def test_regular_lexicon_entries_are_still_parsed(self):
        entries = lexicon.parse_lexicon_page('<dt class="lexique-content-titre">Terme fictif</dt><dd>Définition fictive.</dd>')
        self.assertEqual(entries[0]["terme"], "Terme fictif")
        self.assertEqual(entries[0]["definition"], "Définition fictive.")


class JusticeDictionaryTests(unittest.TestCase):
    def setUp(self):
        self.session = Mock()
        self.enterContext(patch.object(handlers.justice_lexicon_client, "session", self.session))

    def entries(self, *pairs):
        self.session.get.return_value.text = "".join(
            f'<dt class="lexique-content-titre">{title}</dt><dd>{definition}</dd>'
            for title, definition in pairs
        )

    def lookup(self, term, error=False):
        result = handlers.handle_dictionnaire_juridique({"terme": term}, "test")
        self.assertEqual(result["isError"], error)
        return result["content"][0]["text"]

    def check_error(self, term, message):
        self.assertEqual(self.lookup(term, True), f"<tool-use-error>\n{message}\n</tool-use-error>")

    def test_single_suggestion_is_identified_as_a_title(self):
        self.entries(("Fiche Azur", "Définition fictive."))
        self.assertEqual(self.lookup("azur"), "No exact title. These are titles, not definitions. Call again with one exact title:\nFiche Azur")

    def test_each_word_must_match_a_word_start(self):
        self.entries(("Fiche-Étoile", "A"), ("Affiche Étoile", "B"), ("Fiche bleue", "C"))
        self.assertEqual(self.lookup("ETO_fic").splitlines()[1:], ["Fiche-Étoile"])

    def test_only_thirty_distinct_titles_are_shown(self):
        titles = [f"Étoile {i:02}" for i in range(32)]
        self.entries(*[(title, "Exemple.") for title in titles], ("Fiche", "Autre."))
        lines = self.lookup("e").splitlines()
        self.assertEqual(lines[1:-1], titles[:30])
        self.assertEqual(lines[-1], "2 more titles not shown. Use a more specific term.")

    def test_exact_title_returns_each_definition_once(self):
        self.entries(("Azur", "Sens un."), ("Azur", "Sens deux."), ("Azur", "Sens un."))
        self.assertEqual(self.lookup("azur"), "Azur : Sens un.\nAzur : Sens deux.")

    def test_definition_has_original_title_without_link(self):
        self.entries(("Étoile", "Définition fictive."))
        self.assertEqual(self.lookup("ETOILE"), "Étoile : Définition fictive.")

    def test_no_matching_title(self):
        self.entries(("Fiche Azur", "Exemple."))
        self.check_error("fiche verte", "No title contains all the words. The lexicon has a limited number of terms. Try another term.")

    def test_no_letter(self):
        self.check_error("123!", "Invalid arguments. terme: include at least one letter from A to Z.")
        self.session.get.assert_not_called()

    def test_unusable_pages(self):
        for body, message in [
            ("Accès refusé", "The justice.fr security page refused the request."),
            ("<html></html>", "The justice.fr lexicon page has an unexpected structure."),
        ]:
            with self.subTest(body=body):
                self.session.get.return_value.text = body
                self.check_error("azur", message)

    def test_request_errors_hide_exception_details(self):
        response = requests.Response()
        response.status_code = 503
        for error, message in [
            (requests.Timeout("private"), "justice.fr did not respond in time. Try again later."),
            (requests.HTTPError("private", response=response), "The request to justice.fr failed (HTTP 503)."),
            (requests.ConnectionError("private"), "The request to justice.fr failed. Try again later."),
        ]:
            with self.subTest(error=type(error)):
                self.session.get.side_effect = error
                self.check_error("azur", message)

    def test_blank_term(self):
        self.check_error("   ", "Invalid arguments. terme: must not be empty.")
        self.session.get.assert_not_called()
