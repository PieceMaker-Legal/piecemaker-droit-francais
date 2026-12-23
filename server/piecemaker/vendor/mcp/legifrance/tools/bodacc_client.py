#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Client API BODACC pour vérification SIREN"""

import json
import requests
from typing import Dict, Any
from config.settings import BODACC_API_URL
from tools.rate_limit import RateLimitError


def capital_publie(fields, siren):
    personnes = fields.get("listepersonnes")
    if isinstance(personnes, str):
        try:
            personnes = json.loads(personnes)
        except ValueError:
            return ""
    if not isinstance(personnes, dict):
        return ""
    liste = personnes.get("personne")
    for personne in liste if isinstance(liste, list) else [liste]:
        if not isinstance(personne, dict):
            continue
        immatriculation = personne.get("numeroImmatriculation")
        if not isinstance(immatriculation, dict):
            continue
        numero = str(immatriculation.get("numeroIdentification") or "")
        capital = personne.get("capital")
        if "".join(numero.split()) != siren or not isinstance(capital, dict):
            continue
        if capital.get("montantCapital") is not None and capital.get("devise"):
            return f"{capital['montantCapital']} {capital['devise']}"
    return ""


FAMILLES = {
    "Annonces diverses": "autres",
    "Créations": "creations",
    "Dépôts des comptes": "depots_comptes",
    "Immatriculations": "immatriculations",
    "Modifications diverses": "modifications",
    "Procédures collectives": "procedures_collectives",
    "Procédures de conciliation": "conciliations",
    "Procédures de rétablissement professionnel": "retablissements_professionnels",
    "Radiations": "radiations",
    "Ventes et cessions": "ventes_cessions",
}
ALERTES = {
    "procedures_collectives": "procédure(s) collective(s)",
    "conciliations": "procédure(s) de conciliation",
    "retablissements_professionnels": "procédure(s) de rétablissement professionnel",
    "radiations": "radiation(s)",
}


class BodaccClient:
    """Client pour l'API BODACC"""
    
    def __init__(self):
        self.base_url = BODACC_API_URL
    
    def search_by_siren(self, siren: str, offset: int, procedures: bool) -> Dict[str, Any]:
        where = f"registre='{siren}'"
        if procedures:
            where += " AND familleavis_lib='Procédures collectives'"
        params = {
            "where": where,
            "limit": 100,
            "order_by": "dateparution DESC, id DESC",
            "offset": offset
        }
        
        try:
            response = requests.get(self.base_url, params=params, timeout=15)
            response.raise_for_status()
            data = response.json()
            
            if not isinstance(data.get("records"), list) or not isinstance(data.get("total_count"), int):
                return {"success": False, "error": "BODACC returned invalid data. Try again later."}
            records = data["records"]
            
            annonces = []
            for record in records:
                fields = record.get("record", {}).get("fields", {})
                annonces.append({
                    "id": fields.get("id"),
                    "capital": capital_publie(fields, siren),
                    "date_parution": fields.get("dateparution"),
                    "type_avis": fields.get("typeavis_lib"),
                    "famille_avis": fields.get("familleavis_lib"),
                    "commercant": fields.get("commercant"),
                    "ville": fields.get("ville"),
                    "tribunal": fields.get("tribunal"),
                    "jugement": fields.get("jugement"),
                    "acte": fields.get("acte"),
                    "url": fields.get("url_complete")
                })
            
            return {
                "success": True,
                "total": data["total_count"],
                "annonces": annonces
            }
        
        except requests.Timeout:
            message = "BODACC did not respond in time. Try again later."
        except requests.HTTPError as error:
            status = error.response.status_code if error.response is not None else None
            if status == 429:
                message = str(RateLimitError("BODACC", error.response))
            else:
                code = f" (HTTP {status})" if status else ""
                message = f"The BODACC request failed{code}. Try again later."
        except requests.RequestException:
            message = "The BODACC request failed. Try again later."
        return {"success": False, "error": message}

    def get_company_history(self, siren: str, procedures: bool = False) -> Dict[str, Any]:
        annonces = []
        ids = set()
        total = None
        while total is None or len(annonces) < total:
            page = self.search_by_siren(siren, offset=len(annonces), procedures=procedures)
            if not page["success"]:
                return page
            if total is None:
                total = page["total"]
            annonces.extend(page["annonces"])
            ids.update(item["id"] for item in page["annonces"])
            if (page["total"] != total or len(ids) != len(annonces) or len(annonces) > total
                    or (not page["annonces"] and total)):
                return {"success": False, "error": "BODACC returned incomplete results. Try again later."}

        categories = {key: [] for key in FAMILLES.values()}
        for annonce in annonces:
            key = FAMILLES.get(annonce.get("famille_avis"), "autres")
            categories[key].append(annonce)

        alertes = [
            f"⚠️ {len(categories[key])} {label}"
            for key, label in ALERTES.items() if categories[key]
        ]

        return {
            "success": True,
            "siren": siren,
            "total_annonces": len(annonces),
            "categories": categories,
            "alertes": alertes
        }


# Instance globale
bodacc_client = BodaccClient()
