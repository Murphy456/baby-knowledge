"""Validate content and build a website-ready catalog; standard library only."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
registry = json.loads((ROOT / "sources/source-register.yml").read_text(encoding="utf-8"))
sources = {s["id"]: s for s in registry["sources"]}
articles = []
ids = set()
for path in sorted((ROOT / "content").rglob("*.md")):
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---\n"):
        continue  # navigation-only pages
    _, raw, body = text.split("---", 2)
    meta = json.loads(raw)
    required = {"id", "title", "language", "age_months", "tags", "source_ids",
                "content_type", "review_status", "publish", "updated"}
    assert required <= meta.keys(), f"Missing metadata: {path}"
    assert meta["id"] not in ids, f"Duplicate id: {path}"
    ids.add(meta["id"])
    assert len(meta["age_months"]) == 2 and meta["age_months"][0] < meta["age_months"][1]
    assert meta["source_ids"], f"Missing sources: {path}"
    for source_id in meta["source_ids"]:
        assert source_id in sources, f"Unknown source {source_id}: {path}"
        assert sources[source_id]["retrieval_status"] != "blocked", f"Blocked source used: {path}"
    for citation in re.findall(r"\[((?:cdc|aap|nhs)-[a-z0-9-]+)\]", body):
        assert citation in meta["source_ids"], f"Unregistered citation {citation}: {path}"
    assert not meta["publish"] or meta["review_status"] == "reviewed", f"Unreviewed publication: {path}"
    articles.append({**meta, "path": str(path.relative_to(ROOT)),
                     "body_markdown": body.strip(), "search_text": meta["title"] + "\n" + body.strip()})
for path in (ROOT / "content").rglob("*.md"):
    for target in re.findall(r"\]\(([^)]+)\)", path.read_text(encoding="utf-8")):
        if not target.startswith(("http:", "https:", "#")):
            assert (path.parent / target.split("#")[0]).resolve().exists(), f"Broken local link {path}: {target}"
out = ROOT / "data/catalog.json"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps({"schema_version": 1, "articles": articles,
                          "sources": registry["sources"]}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Validated and exported {len(articles)} articles; {sum(a['publish'] for a in articles)} publishable.")

