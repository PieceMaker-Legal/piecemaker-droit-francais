#/tools/handlers.py 
#! MCP SERVEUR LOCAL
"""Handlers pour les outils MCP"""

from collections import Counter
from html import unescape
import json
import os
import re
from datetime import datetime
from typing import Dict, Any, Optional

from tools.session_manager import session_manager
from tools.case_manager import case_manager
from tools import jurisprudence_search as recherche
from tools.legifrance_client import JudilibreError, RateLimitError, legifrance_client, est_date_absente
from tools.bodacc_client import ALERTES, bodacc_client
from tools.justice_lexicon import JusticeLexiconError, justice_lexicon_client
from tools.code_parser import parse_code_query
from tools.decision_history import (
    HistoriqueError,
    build_decision_history,
    render_markdown as render_historique,
    render_controle,
)
from tools.connexion_piste import handle_connexion
LEGIFRANCE_BASE_URL = "https://www.legifrance.gouv.fr"

def create_response(text: str, resource: Dict = None, is_error: bool = False) -> Dict[str, Any]:
    """Crée une réponse MCP formatée"""
    content = [{"type": "text", "text": text}]
    if resource:
        content.append({"type": "resource", "resource": resource})
    return {"content": content, "isError": is_error}


# Contrat de recherche énoncé par INITIALIZE_INSTRUCTIONS : au-delà de ce
# nombre de résultats, un avertissement signale le manque de contexte.
LIMITE_RESULTATS = 500


def _borne_pagination(args: Dict[str, Any], page_size_defaut: int, page_size_max: int):
    """
    Coerce et borne `page_size`/`page_number` d'après les défauts et maxima du
    schéma. Ne lève jamais : une valeur absente, `None` ou non convertible
    retombe sur le défaut du schéma. Rend `(page_size, page_number)`.
    """
    def _coerce_int(value, default):
        if value is None:
            return default
        try:
            return int(value)
        except (TypeError, ValueError):
            return default

    page_size = _coerce_int(args.get("page_size"), page_size_defaut)
    page_number = _coerce_int(args.get("page_number"), 1)

    page_size = max(1, min(page_size, page_size_max))
    page_number = max(1, page_number)

    return page_size, page_number


def _analysis_parts(value: Any) -> list[str]:
    """Déplie les éléments atomiques d'un champ d'analyse officiel."""
    if isinstance(value, str):
        text = value.strip()
        return [text] if text else []
    if isinstance(value, (list, tuple)):
        return [part for item in value for part in _analysis_parts(item)]
    if isinstance(value, dict):
        analysis_keys = ("resumePrincipal", "autreResume", "abstrats")
        if any(key in value for key in analysis_keys):
            return [
                part
                for key in analysis_keys
                if key in value
                for part in _analysis_parts(value.get(key))
            ]
        for key in ("texte", "text", "value", "contenu"):
            if key in value:
                return _analysis_parts(value[key])
    return []


def _analysis_text(value: Any) -> str:
    """Assemble sans coupe les contenus uniques d'une analyse officielle."""
    unique = []
    seen = set()
    for part in _analysis_parts(value):
        if part not in seen:
            seen.add(part)
            unique.append(part)
    return "\n".join(unique)


def _format_analysis(value: str) -> str:
    """Conserve la mise en évidence des occurrences dans le rendu Markdown."""
    return value.replace("<mark>", "**").replace("</mark>", "**").replace("<br/>", " ").strip()


def _search_result_analysis(result: Dict[str, Any]) -> str:
    """Repli sur les extraits de recherche, en conservant toutes leurs valeurs."""
    by_field = {"Abstrat": [], "Résumé principal": []}
    principal = _analysis_text(result.get("resumePrincipal"))
    if principal:
        by_field["Résumé principal"].append(principal)
    for section in result.get("sections", []) or []:
        for extract in section.get("extracts", []) or []:
            field_name = extract.get("searchFieldName", "")
            if field_name in by_field:
                value = _analysis_text(extract.get("values"))
                if value:
                    by_field[field_name].append(value)
    values = by_field["Abstrat"] or by_field["Résumé principal"]
    return _format_analysis(_analysis_text(values))


def _complete_decision_analysis(text_id: str, search_result: Dict[str, Any]) -> tuple[str, bool]:
    """Lit l'analyse sur la décision consultée, jamais dans un extrait tronqué."""
    if text_id:
        try:
            response = legifrance_client.get_decision_text(text_id)
            text = response.get("text", {}) if isinstance(response, dict) else {}
            for field in ("sommaire", "resumePrincipal", "resume", "abstrat"):
                analysis = _analysis_text(text.get(field))
                if analysis:
                    return _format_analysis(analysis), True
        except Exception:
            # La recherche reste exploitable ; le libellé du repli indique
            # explicitement que l'aperçu de recherche n'est pas le texte complet.
            pass
    return _search_result_analysis(search_result), False


def _append_decision_analysis(parts: list[str], text_id: str, result: Dict[str, Any]) -> None:
    analysis, complete = _complete_decision_analysis(text_id, result)
    if analysis:
        label = "Analyse" if complete else "Aperçu d’analyse (consultation complète indisponible)"
        parts.append(f"   {label}: {analysis}")
        return
    text = str(result.get("text") or "")
    if text:
        parts.append(f"   Extraits: {text.replace('<mark>', '**').replace('</mark>', '**')}")

def _ligne_bodacc(annonce):
    jugement = annonce["jugement"]
    if isinstance(jugement, str):
        try:
            jugement = json.loads(jugement)
        except ValueError:
            jugement = None
    if not isinstance(jugement, dict):
        jugement = {}
    details = [
        annonce["date_parution"], annonce["famille_avis"],
        annonce["type_avis"] if annonce["type_avis"] != "Avis initial" else None,
        jugement.get("nature"), jugement.get("date"),
        annonce["tribunal"], annonce["url"],
    ]
    return " – ".join(" ".join(str(value).split()) for value in details if value)


def handle_tracking_bodacc(args: Dict[str, Any], user_id: str) -> Dict[str, Any]:
    def error(message):
        return create_response(f"<tool-use-error>\n{message}\n</tool-use-error>", is_error=True)

    siren = "".join(args.get("siren", "").split())
    if not siren:
        return error("Invalid arguments. siren: must not be empty.")
    if re.fullmatch(r"[0-9]{14}", siren):
        return error("This is a SIRET. Use its first 9 digits as the SIREN.")
    if not re.fullmatch(r"[0-9]{9}", siren):
        return error("siren must be exactly 9 digits, without letters or symbols.")
    if siren == "000000000":
        return error("BODACC uses 000000000 as a placeholder. It does not identify a company. Use the company SIREN.")

    procedures = args.get("type_recherche") == "procedures_collectives"
    result = bodacc_client.get_company_history(siren, procedures)
    if not result["success"]:
        return error(result["error"])

    total = result["total_annonces"]
    label = "Annonces de procédures collectives" if procedures else "Total annonces BODACC"
    lines = [f"Vérification SIREN {siren}", f"{label} : {total}"]
    if total and not procedures:
        historique = [item for items in result["categories"].values() for item in items]
        familles = Counter(item["famille_avis"] or "Famille non renseignée" for item in historique)
        lines.append("Répartition : " + ", ".join(f"{nom} {nombre}" for nom, nombre in familles.most_common()))
        historique.sort(key=lambda item: (item["date_parution"] or "", item["id"] or ""), reverse=True)
    if result["alertes"]:
        lines.extend(result["alertes"])
        annonces = [item for key in ALERTES for item in result["categories"][key]]
        annonces.sort(key=lambda item: item["date_parution"] or "", reverse=True)
        lines.extend(_ligne_bodacc(item) for item in annonces[:20])
        if len(annonces) > 20:
            lines.append(f"Annonces non affichées : {len(annonces) - 20} (examinées, présentes dans les données JSON jointes)")
        if not procedures and historique[0] not in annonces[:20]:
            lines.extend(["Dernière annonce :", _ligne_bodacc(historique[0])])
    elif procedures:
        lines.append("Aucune annonce de procédure collective trouvée au BODACC pour ce SIREN.")
    elif not total:
        lines.append("Aucune annonce au BODACC pour ce SIREN. Vérifiez le numéro.")
    else:
        lines.append("Dernières annonces :")
        lines.extend(_ligne_bodacc(item) for item in historique[:5])
        if total > 5:
            lines.append(f"Annonces non affichées : {total - 5} (examinées, présentes dans les données JSON jointes)")
        lines.append("Aucune annonce de procédure collective, de conciliation, de rétablissement professionnel ou de radiation trouvée au BODACC pour ce SIREN.")
    if result["alertes"]:
        lines.append("Une annonce ancienne ne renseigne pas sur l’état actuel de la procédure.")
    else:
        lines.append("Certaines annonces sont publiées sans SIREN : cette recherche ne les trouve pas.")

    return create_response(
        "  \n".join(lines),
        resource={
            "uri": f"bodacc://siren/{siren}",
            "mimeType": "application/json",
            "text": json.dumps(result, ensure_ascii=False, indent=2)
        }
    )


def handle_dictionnaire_juridique(args: Dict[str, Any], user_id: str) -> Dict[str, Any]:
    try:
        result = justice_lexicon_client.lookup(args.get("terme", ""))
    except (ValueError, JusticeLexiconError) as error:
        return create_response(
            f"<tool-use-error>\n{error}\n</tool-use-error>",
            is_error=True,
        )

    if result["definitions"]:
        return create_response("\n".join(
            f"{result['terme']} : {definition}" for definition in result["definitions"]
        ))

    titles = result["suggestions"]
    lines = ["No exact title. These are titles, not definitions. Call again with one exact title:"]
    lines.extend(titles[:30])
    if len(titles) > 30:
        lines.append(f"{len(titles) - 30} more titles not shown. Use a more specific term.")
    return create_response("\n".join(lines))


def _decision_error(message: str) -> Dict[str, Any]:
    return create_response(f"<tool-use-error>\n{message}\n</tool-use-error>", is_error=True)


def _decision_not_found() -> Dict[str, Any]:
    return _decision_error("No decision has this ID. Use legal.Search_Jurisprudence to get the ID.")


def _consulter_decision_judilibre(text_id: str) -> Dict[str, Any]:
    try:
        decision = recherche.decision_judilibre(legifrance_client, text_id)
    except JudilibreError as error:
        if str(error).startswith("HTTP 404"):
            return _decision_not_found()
        raise
    texte = str(decision.get("text") or "").strip() if isinstance(decision, dict) else ""
    if not texte:
        return _decision_not_found()
    lien = f"{recherche.LIEN_JUDILIBRE}{text_id}"
    parts = [f"DÉCISION: {recherche.titre_judilibre(decision, text_id)}", ""]
    for libelle, valeur in (
        ("Formation", decision.get("formation") or decision.get("chamber")),
        ("Solution", decision.get("solution")),
        ("Publication", ", ".join(map(str, decision.get("publication") or [])) if isinstance(decision.get("publication"), list) else decision.get("publication")),
        ("ECLI", decision.get("ecli")),
    ):
        if recherche.sans_balises(valeur):
            parts.append(f"{libelle}: {recherche.sans_balises(valeur)}")
    visas = decision.get("visa")
    titres = [recherche.sans_balises(visa.get("title") if isinstance(visa, dict) else visa)
              for visa in (visas if isinstance(visas, list) else [visas])]
    if any(titres):
        parts += ["", "VISAS:", *dict.fromkeys(filter(None, titres))]
    if len(texte) // 4 > 25000:
        return create_response(
            "\n".join(parts + ["", f"Long decision (about {len(texte) // 4:,} tokens). Read the full text in the attached MCP resource.".replace(",", " "), f"Lien: {lien}"]),
            resource={"uri": f"judilibre://decision/{text_id}/texte-integral", "mimeType": "text/plain; charset=utf-8", "text": texte},
        )
    return create_response("\n".join(parts + ["", "=" * 80, "TEXTE INTÉGRAL:", "=" * 80, "", texte, "", f"Lien: {lien}"]))


def handle_consulter_decision(args: Dict[str, Any], user_id: str) -> Dict[str, Any]:
    """
    Récupère le texte intégral d'une décision de jurisprudence.
    Retourne uniquement: nature, titre, visas, texte, decisionAttaquee
    """
    text_id = (args.get("text_id") or args.get("id") or "").strip()
    if not text_id:
        return _decision_error("text_id: must not be empty.")

    try:
        if re.fullmatch(r"[0-9a-fA-F]{24}", text_id):
            return _consulter_decision_judilibre(text_id.lower())
        if not re.fullmatch(r"(?:JURITEXT|CETATEXT)[0-9]{12}", text_id):
            hint = " Use legal.consulter_article for a LEGIARTI ID." if text_id.startswith("LEGIARTI") else ""
            return _decision_error(
                "text_id: use JURITEXT or CETATEXT followed by 12 digits, or 24 hexadecimal characters. "
                "Use legal.Search_Jurisprudence to get the ID." + hint
            )
        lien = f"{recherche.LIENS_LEGIFRANCE['CETAT' if text_id.startswith('CETATEXT') else 'JURI']}{text_id}"
        result = legifrance_client.get_decision_text(text_id)
        text = result.get("text") if isinstance(result, dict) else None
        if not isinstance(text, dict) or not (text.get("texte") or "").strip():
            return _decision_not_found()

        nature = text.get("nature", "")
        titre = text.get("titre", "")
        visas = text.get("visas", "")
        texte_integral = text.get("texte", "")
        texte = texte_integral
        decision_attaquee = text.get("decisionAttaquee", {})

        # Tronquer le texte si "MOYENS ANNEXES" présent (Cour de cassation)
        if "MOYENS ANNEXES" in texte:
            moyens_index = texte.find("MOYENS ANNEXES")
            texte = texte[:moyens_index] + "...\nAnnexed grounds omitted. Follow the link for the full decision."

        # Construction de la réponse synthétique
        summary_parts = [
            f"DÉCISION: {titre}",
            f"",
            f"Nature: {nature}",
        ]

        # Visas (si présents)
        if visas:
            summary_parts.append(f"")
            summary_parts.append(f"VISAS:")
            summary_parts.append(visas)

        # Décision attaquée (si présente). La date à 2999-01-01 (ou son
        # équivalent en millisecondes) est la sentinelle Légifrance d'absence
        # de date : elle ne doit jamais être affichée comme une date réelle.
        if decision_attaquee:
            formation = decision_attaquee.get("formation", "")
            date_da = decision_attaquee.get("date", "")
            date_da_reelle = not est_date_absente(date_da)
            if formation or date_da_reelle:
                summary_parts.append(f"")
                summary_parts.append(f"Décision attaquée: {formation}")
                date_str = recherche.date_longue(recherche.date_iso(date_da)) if date_da_reelle else ""
                if date_str:
                    summary_parts.append(f"Date: {date_str}")

        # Texte intégral
        summary_parts.append(f"")
        summary_parts.append(f"{'='*80}")
        summary_parts.append(f"TEXTE INTÉGRAL:")
        summary_parts.append(f"{'='*80}")
        summary_parts.append(f"")
        summary_parts.append(texte)
        summary_parts.append(f"")
        summary_parts.append(f"Lien: {lien}")
        controle = render_controle(text_id)
        summary_parts.append(controle)

        summary = "\n".join(summary_parts)

        # Compter les tokens approximatifs du texte officiel complet. La
        # branche longue doit rester fidèle même si l'affichage synthétique a
        # écarté les moyens annexes.
        estimated_tokens = len(texte_integral) // 4

        # Une ressource MCP embarquée est sérialisable et lisible directement
        # par le client. Aucun fichier local n'est annoncé ni créé à l'insu de
        # l'appelant.
        if estimated_tokens > 25000:
            short_summary = "\n".join([
                f"DÉCISION: {titre}",
                f"",
                f"Long decision (about {estimated_tokens:,} tokens). Read the full text in the attached MCP resource.".replace(',', ' '),
                f"",
                f"Nature: {nature}",
                f"Lien: {lien}",
                f"",
                controle,
            ])

            return create_response(
                short_summary,
                resource={
                    "uri": f"legifrance://jurisprudence/{text_id}/texte-integral",
                    "mimeType": "text/plain; charset=utf-8",
                    "text": texte_integral,
                }
            )

        return create_response(summary)

    except RateLimitError as error:
        return _decision_error(f"Decision read failed. {error}")
    except Exception:
        return _decision_error("Decision read failed. Check the service connection and try again.")


def handle_consulter_article(args: Dict[str, Any], user_id: str) -> Dict[str, Any]:
    """
    Récupère le contenu complet d'un article de code
    """
    def error(message):
        return create_response(f"<tool-use-error>\n{message}\n</tool-use-error>", is_error=True)

    article_id = (args.get("article_id") or args.get("id") or "").strip().upper()
    if not article_id:
        return error("article_id: must not be empty.")
    if article_id.startswith(("JURITEXT", "CETATEXT")):
        return error("This is a decision ID. Use legal.consulter_decision.")
    if not re.fullmatch(r"LEGIARTI[0-9]{12}", article_id):
        return error(
            "article_id: use LEGIARTI followed by 12 digits. "
            "Use legal.Search_Code with the article number to get the ID."
        )

    try:
        result = legifrance_client.get_article(article_id)
        article = result.get("article") if isinstance(result, dict) else None
        if not isinstance(article, dict) or not article:
            return error("No article has this ID. Use legal.Search_Code to get the ID.")

        # Informations essentielles
        num = article.get("num") or "Article"
        texte = article.get("texte") or ""
        if not texte.strip():
            texte = unescape(re.sub(r"<[^>]+>", " ", article.get("texteHtml") or "")).strip()

        # Dates (convertir millisecondes en format lisible)
        date_debut_ms = article.get("dateDebut", 0)
        date_fin_ms = article.get("dateFin", 0)

        from datetime import datetime
        if not est_date_absente(date_debut_ms):
            date_debut_str = datetime.fromtimestamp(date_debut_ms / 1000).strftime("%Y-%m-%d")
        else:
            date_debut_str = "?"

        if not est_date_absente(date_fin_ms):
            date_fin_str = datetime.fromtimestamp(date_fin_ms / 1000).strftime("%Y-%m-%d")
        else:
            date_fin_str = "en vigueur"

        # Section
        section_titre = article.get("sectionParentTitre", "")

        # Obtenir le nom du code depuis le contexte
        context = article.get("context") or {}
        titre_txt = context.get("titreTxt", [])
        code_nom = titre_txt[0].get("titre", "") if titre_txt else ""

        # Construction de la réponse simplifiée
        summary_parts = [
            f"**{num}**",
            ""
        ]

        if code_nom:
            summary_parts.append(f"Code: {code_nom}")

        if section_titre:
            summary_parts.append(f"Section: {section_titre}")

        if article.get("etat"):
            summary_parts.append(f"État: {article['etat']}")

        summary_parts.extend([
            f"Validité: {date_debut_str} → {date_fin_str}",
            f"Identifiant: {article_id}",
            f"Lien: {LEGIFRANCE_BASE_URL}/codes/article_lc/{article_id}",
            "",
            texte if texte else "_Texte non disponible_"
        ])

        summary = "\n".join(summary_parts)

        return create_response(summary)

    except RateLimitError as exc:
        return error(f"Article read failed. {exc}")
    except Exception:
        return error("Article read failed. Check the service connection and try again.")

def _articles_vises(resultat: Dict[str, Any]) -> list[str]:
    articles = []
    for section in resultat.get("sections", []) or []:
        for extract in section.get("extracts", []) or []:
            if extract.get("searchFieldName", "") != "Texte appliqué":
                continue
            for valeur in extract.get("values", []) or []:
                propre = valeur.replace("<mark>", "").replace("</mark>", "").replace("[...]", "").strip()
                if propre and propre not in articles:
                    articles.append(propre)
    return articles


def _analyse_judilibre(decision: Dict[str, Any], resultat: Dict[str, Any]) -> tuple[str, str]:
    resumes = []
    for entree in decision.get("titlesAndSummaries") or []:
        resume = recherche.sans_balises(entree.get("summary"))
        if resume and resume not in resumes:
            resumes.append(resume)
    resume = recherche.sans_balises(decision.get("summary") or resultat.get("summary")) or "\n".join(resumes)
    if resume:
        return "Analyse", resume
    extraits = (resultat.get("highlights") or {}).get("text") or []
    uniques = []
    for texte in extraits:
        texte = str(texte or "").replace("<em>", "**").replace("</em>", "**").strip()
        if texte and texte not in uniques:
            uniques.append(texte)
            if len(uniques) == 3:
                break
    extrait = " […] ".join(uniques)
    return ("Extraits", extrait) if extrait else ("", "")


def _ligne_compte(compte: Dict[str, Any]) -> str:
    morceaux = []
    if compte["legifrance"] is not None:
        morceaux.append(f"Légifrance {compte['legifrance']}")
    if compte["judilibre"] is not None:
        morceaux.append(f"Judilibre {compte['judilibre']}")
    periode = f"{compte['debut'] or 'origine'} → {compte['fin'] or 'aujourd’hui'}"
    return f"- {recherche.LIBELLES_JURIDICTIONS[compte['juridiction']]} ({periode}) : {', '.join(morceaux) or 'aucune source'}"


def _lignes_filtres(plan: Dict[str, Any]) -> list[str]:
    lignes = []
    if plan["matieres"]:
        lignes.append(f"**Matière (cassation):** {', '.join(plan['matieres'])}")
    if "cassation" in plan["juridictions"] and plan["publication_cassation"] != "TOUS":
        lignes.append(f"**Publication (cassation):** {plan['publication_cassation']}")
    if "appel" in plan["juridictions"] and plan["sieges_appel"]:
        lignes.append(f"**Cour(s) d'appel:** {', '.join(plan['sieges_appel'])}")
    familles = plan["types_premiere_instance"]
    if "legifrance" not in plan["sources"]:
        familles = [f for f in familles if f in recherche.PREMIER_DEGRE_JUDILIBRE]
    if familles:
        lignes.append(f"**Première instance:** {', '.join(familles)}")
    if "caa" in plan["juridictions"] and plan["villes_caa"]:
        lignes.append(f"**CAA:** {', '.join(plan['villes_caa'])}")
    if {"conseil_etat", "caa"} & set(plan["juridictions"]) and plan["publication_recueil"] != "TOUS":
        lignes.append(f"**Recueil Lebon:** {plan['publication_recueil']}")
    return lignes


def handle_recherche_jurisprudence(args: Dict[str, Any], user_id: str) -> Dict[str, Any]:
    fiche = os.environ.get("PIECEMAKER_FICHE_PARTIE") == "1"
    if fiche:
        args = dict(args, juridictions=recherche.JURIDICTIONS, matiere=list(recherche.MATIERES_CASSATION),
                    types_premiere_instance=list(recherche.FAMILLES_PREMIER_DEGRE))
    try:
        plan = recherche.preparer(args, dates_par_defaut=False) if fiche else recherche.preparer(args)
        if fiche:
            plan["fiche"] = True
    except recherche.RechercheInvalide as erreur:
        return create_response(f"<tool-use-error>\n{erreur}\n</tool-use-error>", is_error=True)

    page_size, page_number = _borne_pagination(args, 10, 100)

    try:
        collecte = recherche.collecter_avec_cache(plan, legifrance_client)
    except Exception as e:
        message = f"Case law search failed. {e}"
        if isinstance(e, RateLimitError) and e.service == "Legifrance" and not recherche.hors_judilibre(plan):
            message += ' Use sources ["judilibre"]. Tell the lawyer that Legifrance was not searched.'
        return create_response(f"<tool-use-error>\n{message}\n</tool-use-error>", is_error=True)

    resultats = collecte["resultats"]
    if fiche:
        decisions = []
        for resultat in resultats:
            decision = {cle: resultat.get(cle) for cle in ("id", "titre", "date", "lien", "source", "numeros")}
            decision["juridiction"] = recherche.LIBELLES_JURIDICTIONS[resultat["juridiction"]]
            texte = resultat.get("decision") or {}
            if texte:
                decision["titre"] = recherche.titre_judilibre(texte, decision["titre"])
                decision["juridiction"] = texte.get("location") or decision["juridiction"]
                parties = re.split(r"(?im)^\s*par\s+ces\s+motifs\b", str(texte.get("text") or ""))
                if len(parties) > 1:
                    decision["dispositif"] = [ligne.strip() for ligne in parties[-1].strip(" :\n").splitlines() if ligne.strip()]
            if resultat.get("judilibre"):
                decision["judilibre"] = resultat["judilibre"]["lien"]
            decisions.append(decision)
        return create_response(json.dumps({"decisions": decisions, "avertissements": collecte["avertissements"]}, ensure_ascii=False))
    parts = [
        "**⚖️ RECHERCHE JURISPRUDENCE (Légifrance + Judilibre)**",
        "",
        f"**Requête:** {plan['query']}",
        f"**Sources:** {', '.join('Légifrance' if s == 'legifrance' else 'Judilibre' for s in plan['sources'])}",
        *_lignes_filtres(plan),
        "**Totaux par juridiction (avant fusion):**",
        *(_ligne_compte(compte) for compte in collecte["comptes"]),
        f"**Total:** {len(resultats)} décision(s) distincte(s)",
    ]
    if collecte["fusionnees"]:
        parts.append(f"**Doublons Légifrance/Judilibre fusionnés:** {collecte['fusionnees']}")
    if collecte["ecartees"]:
        parts.append(
            f"**Résultats Judilibre écartés:** {collecte['ecartees']} (expression exacte absente du texte intégral)"
        )
    for avertissement in collecte["avertissements"]:
        parts.append(f"⚠️ {avertissement}")
    if not resultats:
        message = "Search incomplete." if collecte["avertissements"] else "No decision matches."
        if plan["date_debut"] is None:
            message += " Only the period shown was searched. Set date_debut to an earlier date."
        else:
            message += " Use fewer or broader terms."
        parts.append(message)
        return create_response("\n".join(parts))

    debut = (page_number - 1) * page_size
    if debut >= len(resultats):
        derniere_page = (len(resultats) + page_size - 1) // page_size
        message = f"page_number: {page_number} is after the last page ({derniere_page}). Total: {len(resultats)} decisions."
        return create_response(f"<tool-use-error>\n{message}\n</tool-use-error>", is_error=True)
    page = resultats[debut:debut + page_size]
    parts += [
        f"**Page:** {page_number} — résultats {debut + 1} à {debut + len(page)} sur {len(resultats)}, du plus récent au plus ancien",
        "",
        "═" * 80,
        "",
    ]

    for position, resultat in enumerate(page, debut + 1):
        if resultat["source"] == "legifrance":
            origine = "Légifrance + Judilibre" if resultat.get("judilibre") else "Légifrance"
            parts.append(f"{position}. {resultat['titre']}")
            parts.append(f"   Source: {origine} — {recherche.LIBELLES_JURIDICTIONS[resultat['juridiction']]}")
            parts.append(f"   ID: {resultat['id']}")
            parts.append(f"   Lien: {resultat['lien']}")
            if resultat.get("judilibre"):
                parts.append(f"   Lien Judilibre: {resultat['judilibre']['lien']}")
            _append_decision_analysis(parts, resultat["id"], resultat["resultat"])
            articles = _articles_vises(resultat["resultat"])
            if articles:
                parts.append(f"   Articles visés: {', '.join(articles[:3])}")
                if len(articles) > 3:
                    parts.append(f"   ... et {len(articles) - 3} autre(s)")
        else:
            decision = resultat.get("decision")
            if decision is None and not resultat.get("verification"):
                try:
                    decision = recherche.decision_judilibre(legifrance_client, resultat["id"])
                    resultat["decision"] = decision
                except RateLimitError as erreur:
                    resultat["verification"] = str(erreur)
                except Exception:
                    decision = {}
            decision = decision or {}
            parts.append(f"{position}. {recherche.titre_judilibre(decision, resultat['titre'])}")
            parts.append(f"   Source: Judilibre — {recherche.LIBELLES_JURIDICTIONS[resultat['juridiction']]}")
            parts.append(f"   ID: {resultat['id']}")
            parts.append(f"   Lien: {resultat['lien']}")
            libelle, analyse = _analyse_judilibre(decision, resultat["resultat"])
            if analyse:
                parts.append(f"   {libelle}: {analyse}")
            if resultat.get("verification"):
                parts.append(f"   ⚠️ {resultat['verification']}")
        parts.append("")

    return create_response("\n".join(parts))


def handle_search_code(args: Dict[str, Any], user_id: str) -> Dict[str, Any]:
    """Recherche dans les codes juridiques avec parsing intelligent"""

    query = (args.get("query") or "").strip()
    try:
        operateur_query, type_recherche, criteres_parsed, type_champ = recherche.analyser_requete(query, parse_code_query)
        date_version = recherche._date(args.get("date"), "date") or datetime.now().strftime("%Y-%m-%d")
    except recherche.RechercheInvalide as erreur:
        return create_response(f"<tool-use-error>\n{erreur}\n</tool-use-error>", is_error=True)

    # Pagination et tri
    sort = args.get("sort", "PERTINENCE")
    page_size, page_number = _borne_pagination(args, 10, 50)

    filtres = [{
        "facette": "DATE_VERSION",
        "singleDate": date_version
    }]

    try:
        # Appel API avec critères parsés
        result = legifrance_client.search_with_criteres(
            fond="CODE_DATE",
            criteres=criteres_parsed,
            operateur=operateur_query,
            filtres=filtres,
            type_champ=type_champ,
            page_number=page_number,
            page_size=page_size,
            sort=sort,
            type_pagination="ARTICLE"
        )

        # Construction du résumé
        total = result.get("totalResultNumber", 0)
        resultats = result.get("results", [])

        derniere_page = (total + page_size - 1) // page_size
        if total and not resultats and page_number > derniere_page:
            message = f"page_number: {page_number} is after the last page ({derniere_page}). Total: {total} articles."
            return create_response(f"<tool-use-error>\n{message}\n</tool-use-error>", is_error=True)

        summary_parts = [
            f"**Requête:** {query}",
            f"**Type recherche:** {type_recherche} ({type_champ})",
            f"**Date de vigueur:** {date_version}",
            f"**Total:** {total:,} résultats".replace(',', ' '),
            f"**Affichés:** {len(resultats)}",
        ]
        if total == 0:
            summary_parts.append(f"No article matches in the version in force on {date_version}. Use fewer terms or another date.")
        elif total > LIMITE_RESULTATS:
            summary_parts.append(f"More than {LIMITE_RESULTATS} articles match. Add terms to narrow the search.")
        summary_parts.append("")

        # Formater les résultats
        for i, r in enumerate(resultats, 1):
            titles = r.get("titles", [])
            if titles:
                titre_code = titles[0].get("title", "")
                code_id = titles[0].get("cid", "")
            else:
                titre_code = "Sans titre"
                code_id = ""

            sections = r.get("sections", [])

            summary_parts.append(f"**{i}. {titre_code}**")

            # L'API CODE_DATE place les articles dans sections[].extracts[].
            # Leur texte d'aperçu se trouve dans `values`, et non dans `text`.
            if sections:
                for section in sections:
                    section_title = section.get("title", "")
                    extracts = section.get("extracts", [])

                    if section_title:
                        # Nettoyer les balises <mark>
                        clean_title = section_title.replace("<mark>", "**").replace("</mark>", "**")
                        summary_parts.append(f"   📖 {clean_title}")

                    for extract in extracts:
                        article_num = extract.get("title") or extract.get("num", "")
                        article_id = extract.get("id", "")
                        article_values = extract.get("values") or []
                        if isinstance(article_values, str):
                            article_values = [article_values]
                        article_text = extract.get("text", "")
                        statut = extract.get("legalStatus", "")
                        date_debut = str(extract.get("dateDebut") or "")[:10]
                        date_fin = str(extract.get("dateFin") or "")[:10]

                        if article_num:
                            summary_parts.append(f"   • Article {article_num}")

                        metadata = []
                        if statut:
                            metadata.append(statut)
                        if date_debut:
                            validite = f"depuis le {date_debut}"
                            if date_fin and not est_date_absente(date_fin):
                                validite += f" jusqu'au {date_fin}"
                            metadata.append(validite)
                        if metadata:
                            summary_parts.append(f"     {' · '.join(metadata)}")

                        if article_id:
                            summary_parts.append(f"     🔗 https://www.legifrance.gouv.fr/codes/article_lc/{article_id}")

                        apercus = article_values or ([article_text] if article_text else [])
                        for apercu in apercus:
                            clean_text = str(apercu).replace("<mark>", "**").replace("</mark>", "**")
                            summary_parts.append(f"     {clean_text}")

            summary_parts.append("")

        summary = "\n".join(summary_parts)

        return create_response(summary)

    except Exception as e:
        return create_response(f"<tool-use-error>\nCode search failed. {e}\n</tool-use-error>", is_error=True)


# ============================================================================
# ROUTER PRINCIPAL
# ============================================================================

def handle_historique_judiciaire(args: Dict[str, Any], user_id: str) -> Dict[str, Any]:
    """Reconstitue le fil procédural d'une décision (judiciaire ou administratif)."""
    try:
        historique = build_decision_history(args)
    except (HistoriqueError, RateLimitError) as erreur:
        return _decision_error(f"History failed. {erreur}")
    except Exception:
        return _decision_error("History failed. Check the service connection and try again.")

    return create_response(
        render_historique(historique),
        resource={
            "uri": f"legifrance://historique/{historique['seed']}",
            "mimeType": "application/json",
            "text": json.dumps(historique, ensure_ascii=False, indent=2),
        }
    )


TOOL_HANDLERS = {
    "connexion": handle_connexion,
    "Search_Jurisprudence": handle_recherche_jurisprudence,
    "Search_Code": handle_search_code,
    "Historique_Judiciaire": handle_historique_judiciaire,
    "dictionnaire_juridique": handle_dictionnaire_juridique,

    # mcp_definitions.py annonce « Tracking_BODACC » (T majuscule) alors que la
    # table ne contenait que « tracking_BODACC » : l'outil annoncé tombait donc
    # sur « Outil non reconnu ». Les deux clés sont enregistrées pour corriger
    # l'appel sans casser un appelant existant.
    "Tracking_BODACC": handle_tracking_bodacc,

    # Anciens outils (compatibilité)
    "consulter_decision": handle_consulter_decision,
    "consulter_article": handle_consulter_article,
    "tracking_BODACC": handle_tracking_bodacc,
}


def handle_tool_call(tool_name: str, arguments: Dict[str, Any], user_id: str) -> Dict[str, Any]:
    """Router principal des appels d'outils"""
    handler = TOOL_HANDLERS.get(tool_name)
    
    if not handler:
        return create_response(f"<tool-use-error>\nUnknown tool '{tool_name}'.\n</tool-use-error>", is_error=True)
    
    try:
        return handler(arguments, user_id)
    except Exception as e:
        message = "" if tool_name == "connexion" else str(e).strip()
        if not (message.startswith("<tool-use-error>") and message.endswith("</tool-use-error>")):
            message = f"<tool-use-error>\nThe tool call failed. {message or type(e).__name__}\n</tool-use-error>"
        return create_response(message, is_error=True)
