import ast
import importlib.machinery
import json
import runpy
import sys
import types
from pathlib import Path


CONSTANTS = {
    "FAMILLES_PREMIER_DEGRE",
    "JURIDICTIONS",
    "MATIERES_CASSATION",
    "PUBLICATIONS_CASSATION",
    "PUBLICATIONS_RECUEIL",
    "SIEGES_APPEL",
    "SOURCES",
    "VILLES_CAA",
}


def evaluate_constant(node, values, active):
    if isinstance(node, ast.Constant):
        return node.value
    if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Load) and node.id in CONSTANTS:
        return resolve_constant(node.id, values, active)
    if isinstance(node, ast.List):
        return [evaluate_constant(item, values, active) for item in node.elts]
    if isinstance(node, ast.Tuple):
        return tuple(evaluate_constant(item, values, active) for item in node.elts)
    if isinstance(node, ast.Set):
        return {evaluate_constant(item, values, active) for item in node.elts}
    if isinstance(node, ast.Dict):
        return {
            evaluate_constant(key, values, active): evaluate_constant(value, values, active)
            for key, value in zip(node.keys, node.values)
        }
    raise ValueError(f"Constante non évaluable sans exécution : {active[-1]}")


def resolve_constant(name, assignments, active):
    if name in active:
        raise ValueError(f"Constante non évaluable sans dépendance cyclique : {name}")
    nodes = assignments.get(name, [])
    if len(nodes) != 1:
        raise ValueError(f"Constante absente ou ambiguë : {name}")
    active.append(name)
    try:
        return evaluate_constant(nodes[0], assignments, active)
    except (TypeError, ValueError, KeyError) as error:
        if str(error).endswith(name):
            raise
        raise ValueError(f"Constante non évaluable : {name}") from error
    finally:
        active.pop()


def load_constants(source):
    tree = ast.parse(source.read_text(encoding="utf-8"), filename=str(source))
    assignments = {}
    for node in tree.body:
        if isinstance(node, ast.Assign):
            targets = node.targets
        elif isinstance(node, ast.AnnAssign):
            targets = [node.target]
        else:
            continue
        for target in targets:
            if isinstance(target, ast.Name) and target.id in CONSTANTS and node.value is not None:
                assignments.setdefault(target.id, []).append(node.value)
    return {name: resolve_constant(name, assignments, []) for name in sorted(CONSTANTS)}


class ProjectImportGuard:
    def __init__(self, root):
        self.root = root.resolve()
        self.project_modules = {path.stem for path in self.root.glob("*.py")}
        self.project_modules.update(path.name for path in self.root.iterdir() if path.is_dir())

    def find_spec(self, fullname, path=None, target=None):
        if fullname in {"tools", "tools.jurisprudence_search"}:
            return None
        if fullname.split(".", 1)[0] in self.project_modules:
            raise ImportError(f"Import d’un autre module du projet refusé : {fullname}")
        spec = importlib.machinery.PathFinder.find_spec(fullname, path)
        if spec is None or spec.origin is None:
            return None
        try:
            Path(spec.origin).resolve().relative_to(self.root)
        except ValueError:
            return None
        raise ImportError(f"Import d’un autre module du projet refusé : {fullname}")


def load_contracts(root):
    constants_source = root / "tools" / "jurisprudence_search.py"
    definitions_source = root / "config" / "mcp_definitions.py"
    constants = load_constants(constants_source)
    tools_package = types.ModuleType("tools")
    tools_package.__path__ = [str(root / "tools")]
    tools_module = types.ModuleType("tools.jurisprudence_search")
    tools_module.__dict__.update(constants)
    previous_tools = sys.modules.get("tools")
    previous_jurisprudence = sys.modules.get("tools.jurisprudence_search")
    sys.modules["tools"] = tools_package
    sys.modules["tools.jurisprudence_search"] = tools_module
    guard = ProjectImportGuard(root)
    sys.meta_path.insert(0, guard)
    try:
        definitions = runpy.run_path(str(definitions_source))
    finally:
        sys.meta_path.remove(guard)
        if previous_tools is None:
            sys.modules.pop("tools", None)
        else:
            sys.modules["tools"] = previous_tools
        if previous_jurisprudence is None:
            sys.modules.pop("tools.jurisprudence_search", None)
        else:
            sys.modules["tools.jurisprudence_search"] = previous_jurisprudence
    return {
        "initializeInstructions": definitions["INITIALIZE_INSTRUCTIONS"],
        "instructionsConnexion": definitions["INSTRUCTIONS_CONNEXION"],
        "tools": definitions["MCP_TOOLS"],
        "connectionTool": definitions["OUTIL_CONNEXION"],
        "resources": definitions["MCP_RESOURCES"],
    }


def main():
    root = Path(__file__).resolve().parent.parent
    output = root / "contracts.json"
    try:
        serialized = json.dumps(load_contracts(root), ensure_ascii=False, indent=2) + "\n"
    except (ImportError, OSError, SyntaxError, TypeError, ValueError, KeyError) as error:
        print(f"Export des contrats refusé : {error}", file=sys.stderr)
        return 2
    if "--check" in sys.argv[1:]:
        try:
            current = output.read_text(encoding="utf-8")
        except OSError as error:
            print(f"Lecture du catalogue impossible : {error}", file=sys.stderr)
            return 2
        if current != serialized:
            print(f"{output.name} ne correspond pas aux définitions Python", file=sys.stderr)
            return 1
        return 0
    output.write_text(serialized, encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
