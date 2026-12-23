import json
import re
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from typing import Any, Optional

ATTENTE_COURTE = timedelta(seconds=5)
PAUSE_SANS_HORAIRE = timedelta(minutes=1)
PAUSE_MAX = timedelta(minutes=15)
REMISE_A_ZERO_MINUIT_UTC = ("Legifrance", "Judilibre")


def maintenant() -> datetime:
    return datetime.now(timezone.utc)


def heure_locale(instant: datetime) -> str:
    if instant.second or instant.microsecond:
        instant = instant.replace(second=0, microsecond=0) + timedelta(minutes=1)
    return instant.astimezone().strftime("%Y-%m-%d %H:%M local time (UTC%z)")


def _entete(reponse: Any, nom: str) -> str:
    try:
        valeur = reponse.headers.get(nom)
    except AttributeError:
        return ""
    return valeur.strip() if isinstance(valeur, str) else ""


def _reprise_piste(reponse: Any) -> Optional[datetime]:
    try:
        fenetres = [
            float(limite["window"])
            for limite in json.loads(_entete(reponse, "x-rate-limit"))
            if float(limite["remaining"]) <= 0
        ]
        return maintenant() + timedelta(seconds=max(max(fenetres), 1))
    except (ValueError, TypeError, KeyError, OverflowError):
        return None


def _reprise_retry_after(reponse: Any) -> Optional[datetime]:
    valeur = _entete(reponse, "Retry-After")
    try:
        if valeur.isdigit():
            return maintenant() + timedelta(seconds=max(int(valeur), 1))
        date = parsedate_to_datetime(valeur)
        return date if date.tzinfo else date.replace(tzinfo=timezone.utc)
    except (ValueError, TypeError, OverflowError):
        return None


def _reprise_bodacc(reponse: Any) -> Optional[datetime]:
    dates = []
    for prefixe in ("X-RateLimit-", "X-RateLimit-dataset-"):
        if _entete(reponse, prefixe + "Remaining") != "0":
            continue
        try:
            date = datetime.fromisoformat(_entete(reponse, prefixe + "Reset"))
            dates.append(date if date.tzinfo else date.replace(tzinfo=timezone.utc))
        except ValueError:
            continue
    return max(dates, default=None)


def _message_du_service(reponse: Any) -> str:
    texte = getattr(reponse, "text", None)
    if not isinstance(texte, str) or texte.lstrip().startswith("<"):
        return ""
    texte = re.sub(r"https?://\S+", "[URL]", texte)
    return re.sub(r"\s+", " ", texte).strip()[:160]


class RateLimitError(Exception):
    def __init__(self, service: str, reponse: Any = None):
        self.service = service
        self.reprise = _reprise_piste(reponse) or _reprise_retry_after(reponse) or _reprise_bodacc(reponse)
        self.attente_courte = self.reprise is not None and self.reprise - maintenant() <= ATTENTE_COURTE
        self.pause = min(self.reprise or maintenant() + PAUSE_SANS_HORAIRE, maintenant() + PAUSE_MAX)
        super().__init__(f"{service} refused the call (HTTP 429). {self.explication(reponse)}")

    def explication(self, reponse: Any) -> str:
        if self.attente_courte:
            return "Reason: too many calls in one second. Wait 5 seconds before the next call."
        if self.reprise:
            return (
                f"Reason: the request quota is used up. Calls resume at {heure_locale(self.reprise)}. "
                f"Tell the lawyer this time. Do not call {self.service} before it."
            )
        texte = "Too many requests. Wait before the next call. Do not retry immediately. The service gave no resume time."
        if self.service in REMISE_A_ZERO_MINUIT_UTC:
            minuit = (maintenant() + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
            texte += f" If its daily quota is used up, calls resume at {heure_locale(minuit)}."
        message = _message_du_service(reponse)
        return f'{texte} Service message: "{message}"' if message else texte
