"""Connexion du serveur à PISTE par le presse-papiers de l'utilisateur."""

import os
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, Optional

import requests

from config.settings import JUDILIBRE_API_URL, LEGIFRANCE_API_URL, LEGIFRANCE_OAUTH_URL
from tools.legifrance_client import legifrance_client
from tools.rate_limit import RateLimitError

DELAI_SECONDES = 20
LONGUEUR_MAX = 200
REESSAYER = "If the Client Secret is still on the clipboard, try again later with etape=client_secret. Otherwise, copy it again first."


_client_id: Optional[str] = None


def fichier_env() -> Path:
    chemin = (os.getenv("LEGIFRANCE_ENV_FILE") or "").strip()
    return Path(chemin).expanduser() if chemin else Path.home() / ".config" / "mcp-legifrance" / ".env"


def connecte() -> bool:
    return bool(legifrance_client.client_id and legifrance_client.client_secret)


def lire_presse_papiers() -> Optional[str]:
    commande = (
        ["powershell.exe", "-NoProfile", "-NonInteractive", "-Command", "Get-Clipboard -Raw"]
        if sys.platform == "win32"
        else ["pbpaste"]
    )
    try:
        return subprocess.run(commande, capture_output=True, text=True, timeout=DELAI_SECONDES).stdout.strip()
    except (OSError, subprocess.SubprocessError):
        return None


def _erreur_service(nom: str, reponse: requests.Response) -> str:
    statut = reponse.status_code
    if nom != "PISTE" and statut in (401, 403):
        return (
            f"The application cannot access {nom} (HTTP {statut}). "
            f"Accept the terms for {nom} in step 2. Select {nom} under « Sélectionner les API » "
            f"in the PRODUCTION application. Allow up to two minutes for access. {REESSAYER}"
        )
    cause = str(RateLimitError(nom, reponse)) if statut == 429 else f"{nom} is unavailable (HTTP {statut})."
    verification = " The credentials were not checked." if nom == "PISTE" else ""
    return f"{cause}{verification} {REESSAYER}"


def valider(client_id: str, client_secret: str) -> Optional[str]:
    try:
        reponse = requests.post(
            LEGIFRANCE_OAUTH_URL,
            data={
                "grant_type": "client_credentials",
                "client_id": client_id,
                "client_secret": client_secret,
                "scope": "openid",
            },
            timeout=DELAI_SECONDES,
        )
        if reponse.status_code in (400, 401, 403):
            return (
                "PISTE rejected the credentials. Ask the user to copy both the Client ID and the Client Secret again "
                "from the PRODUCTION application. Restart with etape=client_id."
            )
        if not reponse.ok:
            return _erreur_service("PISTE", reponse)
        try:
            jeton = reponse.json().get("access_token")
        except ValueError:
            jeton = None
        if not jeton:
            return f"PISTE returned no access token. {REESSAYER}"

        entetes = {"Authorization": f"Bearer {jeton}", "Accept": "application/json"}
        legifrance = requests.post(
            f"{LEGIFRANCE_API_URL}/search",
            headers=entetes,
            json={
                "fond": "CODE_DATE",
                "recherche": {
                    "champs": [{
                        "typeChamp": "ALL",
                        "criteres": [{"typeRecherche": "UN_DES_MOTS", "valeur": "code civil", "operateur": "ET"}],
                        "operateur": "ET",
                    }],
                    "filtres": [],
                    "pageNumber": 1,
                    "pageSize": 1,
                    "operateur": "ET",
                    "sort": "SIGNATURE_DATE_DESC",
                    "typePagination": "DEFAUT",
                },
            },
            timeout=DELAI_SECONDES,
        )
        if not legifrance.ok:
            return _erreur_service("Légifrance", legifrance)

        judilibre = requests.get(f"{JUDILIBRE_API_URL}/healthcheck", headers=entetes, timeout=DELAI_SECONDES)
        if not judilibre.ok:
            return _erreur_service("JUDILIBRE", judilibre)
    except requests.RequestException:
        return f"The connection failed. {REESSAYER}"
    return None


def enregistrer(client_id: str, client_secret: str) -> None:
    fichier = fichier_env()
    valeurs: Dict[str, str] = {}
    autres = []
    if fichier.exists():
        for ligne in fichier.read_text(encoding="utf-8").splitlines():
            cle, egal, valeur = ligne.partition("=")
            if egal and cle.strip().replace("_", "").isalnum():
                valeurs[cle.strip()] = valeur.strip()
            elif ligne.strip():
                autres.append(ligne)
    valeurs.update(
        LEGIFRANCE_CLIENT_ID=client_id,
        LEGIFRANCE_CLIENT_SECRET=client_secret,
        LEGIFRANCE_ENV="production",
    )
    corps = "\n".join([*autres, *(f"{cle}={valeur}" for cle, valeur in valeurs.items())]) + "\n"
    fichier.parent.mkdir(parents=True, exist_ok=True)
    temporaire = fichier.with_name(f"{fichier.name}.tmp-{os.getpid()}")
    descripteur = os.open(temporaire, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        with os.fdopen(descripteur, "w", encoding="utf-8") as sortie:
            sortie.write(corps)
        os.replace(temporaire, fichier)
    except OSError:
        temporaire.unlink(missing_ok=True)
        raise


def _reponse(texte: str, erreur: bool = False) -> Dict[str, Any]:
    if erreur:
        texte = f"<tool-use-error>\n{texte}\n</tool-use-error>"
    return {"content": [{"type": "text", "text": texte}], "isError": erreur}


def handle_connexion(args: Dict[str, Any], user_id: str) -> Dict[str, Any]:
    global _client_id

    if connecte():
        return _reponse("The server is already connected to PISTE.")

    etape = args.get("etape")
    if etape not in ("client_id", "client_secret"):
        return _reponse("Invalid arguments. etape: must be one of: client_id, client_secret.", erreur=True)

    valeur = lire_presse_papiers()
    if valeur is None:
        return _reponse(
            "Cannot read the clipboard. The user can set LEGIFRANCE_CLIENT_ID and "
            f"LEGIFRANCE_CLIENT_SECRET in {fichier_env()} and open a new session.",
            erreur=True,
        )
    if not valeur or len(valeur) > LONGUEUR_MAX or any(c.isspace() for c in valeur):
        return _reponse(
            "The clipboard does not contain a PISTE credential. Ask the user to copy the value "
            f"from « Identifiants Oauth » and confirm. Retry with etape={etape}.",
            erreur=True,
        )

    if etape == "client_id":
        _client_id = valeur
        return _reponse(
            "Client ID received. Ask the user to click « Consulter le secret » and copy the Client Secret. "
            "After confirmation, call this tool with etape=client_secret."
        )

    if not _client_id:
        return _reponse("Missing Client ID. Start with etape=client_id.", erreur=True)
    if valeur == _client_id:
        return _reponse(
            "The clipboard still contains the Client ID. Ask the user to copy the Client Secret and confirm. "
            "Retry with etape=client_secret.",
            erreur=True,
        )

    refus = valider(_client_id, valeur)
    if refus:
        return _reponse(refus, erreur=True)

    try:
        enregistrer(_client_id, valeur)
    except OSError:
        return _reponse(
            f"Cannot save the credentials. Check folder permissions and free disk space. {REESSAYER}",
            erreur=True,
        )
    legifrance_client.client_id = _client_id
    legifrance_client.client_secret = valeur
    legifrance_client.access_token = None
    legifrance_client.token_expires_at = None
    legifrance_client.refus.clear()
    _client_id = None
    return _reponse(
        f"Connected to PISTE. Credentials saved in {fichier_env()}. The user can clear the clipboard. "
        "If the search tools do not appear, open a new session."
    )
