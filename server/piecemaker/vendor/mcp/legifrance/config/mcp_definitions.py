#/config/mcp_definitions.py 
#! MCP SERVEUR LOCAL
"""Définition des outils MCP disponibles"""

INITIALIZE_INSTRUCTIONS = (
    "Write one query from the legal question. Use the user's own terms. "
    "Before you add or substitute a similar term, check its legal definition. "
    "For example, résiliation ends a contract for the future. The effect of annulation is retroactive. "
    "Add only precise legal context. Use quotation marks for exact phrases. "
    "ET requires both terms. OU accepts either term. Use parentheses to group alternatives. "
    "Example: \"société anonyme\" ET \"révocation\" ET (\"dirigeant\" OU \"mandataire social\"). "
    "If the user names an article, include it in the query. Set the search dates to match the applicable version. "
    "More than 500 results trigger a warning. Then narrow the query. "
    "If relevant facts or the applicable law are uncertain, ask for clarification."
)

from tools.jurisprudence_search import (
    FAMILLES_PREMIER_DEGRE,
    JURIDICTIONS,
    MATIERES_CASSATION,
    PUBLICATIONS_CASSATION,
    PUBLICATIONS_RECUEIL,
    SIEGES_APPEL,
    SOURCES,
    VILLES_CAA,
)

QUERY_DESCRIPTION = "Use ET for both terms and OU for alternatives. Use quotes for exact phrases and parentheses for groups."

QUERY_PREMIERE_INSTANCE_DESCRIPTION = (
    "For premiere_instance, unquoted words use OU if you omit ET and OU."
)

FILTRES_RECHERCHE = {
    "sources": {
        "type": "array",
        "items": {"type": "string", "enum": SOURCES},
        "minItems": 1,
        "description": "Both sources are active by default. Judilibre covers judicial courts only."
    },
    "matiere": {
        "type": "array",
        "items": {"type": "string", "enum": list(MATIERES_CASSATION)},
        "minItems": 1,
        "description": "Required for cassation. Select CIVIL, COMMERCIAL, PENAL or SOCIAL to filter chambers. Joint formations are always included. Select all four for all chambers."
    },
    "publication_cassation": {
        "type": "string",
        "enum": list(PUBLICATIONS_CASSATION),
        "default": "TOUS",
        "description": "For cassation, use PUBLIE for decisions in the Bulletin and INEDIT for unpublished decisions."
    },
    "sieges_appel": {
        "type": "array",
        "items": {"type": "string", "enum": SIEGES_APPEL},
        "description": "Select appeal courts by city. Omit for all cities."
    },
    "types_premiere_instance": {
        "type": "array",
        "items": {"type": "string", "enum": list(FAMILLES_PREMIER_DEGRE)},
        "minItems": 1,
        "description": """Required for premiere_instance. Select court types by subject.
Civil: TRIBUNAL_JUDICIAIRE, TRIBUNAL_GRANDE_INSTANCE, TRIBUNAL_INSTANCE.
Commercial: TRIBUNAL_COMMERCE. Employment: CONSEIL_PRUDHOMMES. Social security: TRIBUNAL_SECURITE_SOCIALE.
Criminal: TRIBUNAL_CORRECTIONNEL. Rural leases: TRIBUNAL_BAUX_RURAUX.
Small claims before 2017: JURIDICTION_PROXIMITE. Overseas: OUTRE_MER. Jurisdiction disputes: TRIBUNAL_CONFLITS.
Judilibre covers only TRIBUNAL_JUDICIAIRE and TRIBUNAL_COMMERCE."""
    },
    "villes_caa": {
        "type": "array",
        "items": {"type": "string", "enum": VILLES_CAA},
        "description": "Select administrative appeal courts by city. Omit for all cities."
    },
    "publication_recueil": {
        "type": "string",
        "enum": PUBLICATIONS_RECUEIL,
        "default": "TOUS",
        "description": "For conseil_etat and caa, use PUBLIE for decisions in the Recueil Lebon."
    }
}

INSTRUCTIONS_CONNEXION = (
    "Legal search requires PISTE credentials. Offer to guide the user with `connexion`."
)

OUTIL_CONNEXION = {
    "name": "connexion",
    "description": """Connect to Légifrance and JUDILIBRE through PISTE. Use the user's language. Give one step at a time.
Never ask for the Client ID or Client Secret in the conversation. Never repeat them. Use only the clipboard.

1. Register at https://piste.gouv.fr/registration
Leave « Code de l'organisation » empty. PISTE then assigns the account to the « Universelle » organization. Select « J'accepte les termes des CGU ». Complete the check. Click « S'inscrire ».
Activate the account by email. Sign in at https://piste.gouv.fr/se-connecter

2. Accept the terms at https://piste.gouv.fr/apimgt/consentement-cgu-api
Use « Recherche » to find Légifrance, then JUDILIBRE. Select each PROD row. Click « Valider mes choix CGU ».

3. At https://piste.gouv.fr/apps click « Créer une application ». Keep PRODUCTION. APP_SANDBOX does not work.
Enter the application name, email, firm and contact name. Under « Sélectionner les API », select « Souscrite » for both APIs. If disabled, repeat step 2. Save the application.

4. Open « Identifiants Oauth » in the PRODUCTION application. Ask the user to copy the Client ID. After confirmation, call etape=client_id.
Ask the user to click « Consulter le secret » and copy the Client Secret. After confirmation, call etape=client_secret.
The tool reads the clipboard, checks both credentials and saves them locally. It never returns them.""",
    "inputSchema": {
        "type": "object",
        "properties": {
            "etape": {
                "type": "string",
                "enum": ["client_id", "client_secret"],
                "description": "The credential the user copied to the clipboard."
            }
        },
        "required": ["etape"],
        "additionalProperties": False
    },
    "annotations": {"readOnlyHint": False, "destructiveHint": False, "openWorldHint": False}
}

MCP_TOOLS = [
# ============================================================================
    # OUTILS RECHERCHE JURISPRUDENCE - VERSION OPTIMISÉE
    # ============================================================================
    {
        "name": "Search_Jurisprudence",
        "description": (
            "Search Legifrance and Judilibre with one query. Use matiere for cassation and types_premiere_instance for premiere_instance. "
            "For appeal decisions from 2023 on and first-instance decisions from 2024 on, use Judilibre. "
            "Only Legifrance covers administrative courts. Decisions with the same court, date and number merge. "
            "The tool returns up to 500 top-ranked decisions, newest first. Narrow the query if you get a limit warning. "
            "The tool checks quoted phrases in Judilibre full texts and removes and counts decisions without the exact phrase. "
            "Use legal.consulter_decision with an ID from either source to read the decision."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": f"{QUERY_DESCRIPTION} {QUERY_PREMIERE_INSTANCE_DESCRIPTION}"
                },
                "juridictions": {
                    "type": "array",
                    "items": {"type": "string", "enum": JURIDICTIONS},
                    "minItems": 1,
                    "description": "Select one or more courts."
                },
                **FILTRES_RECHERCHE,
                "date_debut": {
                    "type": "string",
                    "description": "Earliest decision date (YYYY-MM-DD). Default: 3 years ago for appel and caa, 5 years ago for other courts."
                },
                "date_fin": {
                    "type": "string",
                    "description": "Latest decision date (YYYY-MM-DD). Default: today."
                },
                "page_size": {
                    "description": "Decisions per page. Range: 1 to 100. Default: 10.",
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 100,
                    "default": 10
                },
                "page_number": {
                    "description": "Page number. Minimum: 1. Default: 1.",
                    "type": "integer",
                    "minimum": 1,
                    "default": 1
                }
            },
            "required": ["query", "juridictions"]
        }
    },
    {
        "name": "Search_Code",
        "description": (
            "Search French codes on Legifrance. To find one article, enter only its number (1240 or L1234-1). "
            "Then select the code in the results. "
            "When available, results show the code name, article number, status, dates in force, excerpts and a link. "
            "Use the article ID (LEGIARTI...) at the end of the link for legal.consulter_article."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": (
                        "A number alone searches by article number in all codes. Adding a code name searches the full text. "
                        "Use ET for all terms (the default between words) or OU for alternatives. "
                        "Use quotes for an exact phrase and parentheses to group terms."
                    )
                },
                "date": {
                    "type": "string",
                    "description": "Search the version in force on this date (YYYY-MM-DD). Default: today."
                },
                "sort": {
                    "type": "string",
                    "enum": ["PERTINENCE", "DATE_VERSION_ASC", "DATE_VERSION_DESC"],
                    "default": "PERTINENCE",
                    "description": "Sort by relevance (default) or version date."
                },
                "page_size": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 50,
                    "default": 10,
                    "description": "Articles per page. Range: 1 to 50. Default: 10."
                },
                "page_number": {
                    "type": "integer",
                    "minimum": 1,
                    "default": 1,
                    "description": "Page number. Minimum: 1. Default: 1."
                }
            },
            "required": ["query"]
        }
    },
    {
        "name": "consulter_article",
        "description": "Read one version of a code article. Get the text, dates in force and link. For another date, use legal.Search_Code again with that date.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "article_id": {
                    "type": "string",
                    "minLength": 1,
                    "description": "Use the ID from legal.Search_Code (LEGIARTI followed by 12 digits)."
                }
            },
            "required": ["article_id"]
        }
    },
        {
            "name": "consulter_decision",
            "description": "Read one decision from Legifrance or Judilibre. Get the ID from legal.Search_Jurisprudence.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "text_id": {
                        "type": "string",
                        "description": "Legifrance ID (JURITEXT000000000001 or CETATEXT000000000002) or Judilibre ID (abcdef0123456789abcdef01)."
                    }
                },
                "required": ["text_id"]
            }
        },
    {
        "name": "Historique_Judiciaire",
        "description": (
            "Get two separate lists for one decision: its procedural history from the official metadata, "
            "and the decisions that cite its case number. "
            "A citation is not an appeal. "
            "The metadata gives only the court and date, so it cannot distinguish decisions from the same court on the same day. "
            "Administrative decisions (CETATEXT) have citations only, with no procedural history. "
            "The result indicates if either list is incomplete."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "text_id": {
                    "type": "string",
                    "description": "Use JURITEXT or CETATEXT followed by 12 digits for the starting decision."
                },
                "max_decisions": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 60,
                    "default": 20,
                    "description": "Maximum number of decisions in the procedural history."
                },
                "max_citations": {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 200,
                    "default": 50,
                    "description": "Maximum number of citing decisions. Set to 0 to skip citations."
                },
                "max_api_calls": {
                    "type": "integer",
                    "minimum": 2,
                    "maximum": 600,
                    "default": 200,
                    "description": "Maximum number of API calls for both lists."
                }
            },
            "required": ["text_id"]
        }
    },
    # ============================================================================
    # TOOL 4 : TRACKING (BODACC)
    # ============================================================================
    {
        "name": "Tracking_BODACC",
        "description": "Search BODACC notices published since 2008 by SIREN. In complet and historique modes, the text shows the number of notices for each family. It then shows up to 20 insolvency, conciliation, professional recovery and removal notices. If there are none in these families, it shows the 5 most recent notices. The attached JSON contains all notices for the selected mode. The notices do not show the current status of the company. Some notices have no SIREN. This tool cannot find them.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "siren": {
                    "type": "string",
                    "minLength": 1,
                    "description": "Enter the 9 digits of the SIREN. Spaces are permitted."
                },
                "type_recherche": {
                    "type": "string",
                    "enum": ["complet", "procedures_collectives", "historique"],
                    "description": "Use complet or historique for all notices. Both give the same result. Use procedures_collectives for insolvency notices only. This mode does not include conciliation, professional recovery or removal notices.",
                    "default": "complet"
                }
            },
            "required": ["siren"]
        }
    },
    {
        "name": "dictionnaire_juridique",
        "description": (
            "Search the justice.fr legal lexicon for the general public. "
            "Enter an exact title to get all its definitions. Otherwise, get up to 30 matching titles. "
            "Ignore case and accents. No Legifrance credentials are necessary."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "terme": {
                    "type": "string",
                    "minLength": 1,
                    "description": "Enter a French legal term. Use an exact title for definitions or the start of each word to find matching titles. Ignore case and accents."
                }
            },
            "required": ["terme"],
            "additionalProperties": False
        }
    },

]

for _tool in MCP_TOOLS:
    _tool["annotations"] = {
        "readOnlyHint": True,
        "destructiveHint": False,
        "openWorldHint": True,
    }

# ============================================================================
# RESSOURCES MCP
# ============================================================================

MCP_RESOURCES = [
    {
        "uri": "resource://dictionnaire-juridique",
        "name": "Lexique API Légifrance",
        "description": "Définitions et terminologie des données de l’API Légifrance",
        "mimeType": "text/markdown"
    }
]


# ============================================================================
# MAPPING FILTRES PAR FOND
# ============================================================================
