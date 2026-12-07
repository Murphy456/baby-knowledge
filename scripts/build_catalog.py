"""Validate canonical Markdown and export the catalog; standard library only."""
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
try:
    from .content_policy import validate_article, validate_source, ASCII_WHITESPACE
except ImportError:
    from content_policy import validate_article, validate_source, ASCII_WHITESPACE

def build_catalog(root=None, today_iso=None, require_summary=True):
    root = Path(root) if root is not None else Path(__file__).resolve().parents[1]
    today_iso = today_iso or datetime.now(timezone(timedelta(hours=8))).date().isoformat()
    registry = json.loads((root / "sources/source-register.yml").read_text(encoding="utf-8"))
    sources = {}
    for source in registry["sources"]:
        validate_source(source, today_iso)
        if source["id"] in sources:
            raise ValueError(f"Duplicate source: {source['id']}")
        sources[source["id"]] = source
    pending, ids = [], set()
    for path in sorted((root / "content").rglob("*.md")):
        text = path.read_text(encoding="utf-8")
        if not text.startswith("---\n"):
            continue
        _, raw, body = text.split("---", 2)
        meta = json.loads(raw)
        article_id = meta.get("id")
        if not isinstance(article_id, str) or article_id in ids:
            raise ValueError(f"Invalid or duplicate article ID: {path}")
        ids.add(article_id)
        pending.append((path, {**meta, "body_markdown": body.strip(ASCII_WHITESPACE)}))
    articles = []
    for path, article in pending:
        try:
            validated = validate_article(article, sources, ids, today_iso, require_summary)
        except ValueError as error:
            raise ValueError(f"{path.relative_to(root)}: {error}") from error
        articles.append({**validated, "path": path.relative_to(root).as_posix(),
                         "search_text": article["title"] + "\n" + article["body_markdown"]})
    for path in (root / "content").rglob("*.md"):
        for target in re.findall(r"\]\(([^)]+)\)", path.read_text(encoding="utf-8")):
            if not target.startswith(("http:", "https:", "#")) and not (path.parent / target.split("#")[0]).resolve().exists():
                raise ValueError(f"Broken local link {path}: {target}")
    catalog = {"schema_version": 1, "articles": articles, "sources": registry["sources"]}
    out = root / "data/catalog.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if (root / "website").is_dir():
        snapshot = {**catalog, "articles": [{key: value for key, value in article.items() if key != "search_text"} for article in articles]}
        snapshot_path = root / "website/data/catalog.json"
        snapshot_path.parent.mkdir(parents=True, exist_ok=True)
        snapshot_path.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return catalog

if __name__ == "__main__":
    result = build_catalog()
    print(f"Validated and exported {len(result['articles'])} articles; {sum(a['publish'] for a in result['articles'])} publishable.")
