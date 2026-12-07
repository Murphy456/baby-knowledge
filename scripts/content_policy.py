"""Pure validation and review rules for canonical Markdown."""
import hashlib
import json
import re
from datetime import date
from urllib.parse import urlsplit

IDENTIFIER = re.compile(r"^[a-z][a-z0-9_-]*$")
ASCII_WHITESPACE = " \t\n\r\v\f"
SOURCE_STATUSES = {"read", "search_excerpt", "blocked", "unread", "editor_entered"}

FINGERPRINT = re.compile(r"^[0-9a-f]{64}$")

def valid_date(value):
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        return False
    try:
        date.fromisoformat(value)
        return True
    except ValueError:
        return False

def validate_source(source, today_iso):
    if not isinstance(source.get("id"), str) or not IDENTIFIER.fullmatch(source["id"]):
        raise ValueError("Invalid source ID")
    if source.get("retrieval_status") not in SOURCE_STATUSES or (source.get("original_retrieval_status") is not None and source["original_retrieval_status"] not in SOURCE_STATUSES):
        raise ValueError("Invalid source status")
    if source.get("original_retrieval_status") == "search_excerpt" and source.get("retrieval_status") == "read" and not source.get("verified_at"):
        raise ValueError("Excerpt upgrade needs full-text verification")
    version = source.get("evidence_version", 1)
    if type(version) is not int or version < 1:
        raise ValueError(f"Invalid evidence_version: {source['id']}")
    parsed = urlsplit(source.get("url", ""))
    if parsed.scheme not in ("http", "https") or not parsed.netloc or parsed.username or parsed.password:
        raise ValueError(f"Invalid source URL: {source['id']}")
    for field in ("accessed", "verified_at", "source_updated"):
        value = source.get(field)
        if value is not None and (not valid_date(value) or value > today_iso):
            raise ValueError(f"Invalid {field}: {source['id']}")
    if source.get("verified_at") and (source.get("verification_method") != "full_text" or source.get("retrieval_status") != "read"):
        raise ValueError(f"Full-text verification method required: {source['id']}")

def build_review_payload(article, sources):
    source_ids = sorted(article.get("source_ids", []))
    versions = []
    for source_id in source_ids:
        if source_id not in sources:
            raise ValueError(f"Unknown source: {source_id}")
        source = sources[source_id]
        versions.append({"evidence_version": source.get("evidence_version", 1),
                         "id": source_id, "region": source.get("region") or "", "url": source["url"]})
    return {"age_months": article["age_months"],
            "body_markdown": article["body_markdown"].replace("\r\n", "\n").replace("\r", "\n").strip(ASCII_WHITESPACE),
            "help_heading": article.get("help_heading") or "", "related_ids": article.get("related_ids") or [],
            "source_ids": source_ids, "source_versions": versions, "summary": article.get("summary", ""),
            "tags": sorted(article["tags"]), "title": article["title"]}

def compute_content_sha256(article, sources):
    payload = json.dumps(build_review_payload(article, sources), ensure_ascii=False,
                         sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()

def validate_clinical_review(article, current_sha256, today_iso):
    if article.get("review_status") != "reviewed":
        if article.get("publish"):
            raise ValueError("Unreviewed publication")
        return
    if re.search(r"尚未经(?:临床)?专业(?:人员)?审校", article.get("body_markdown", "")):
        raise ValueError("Clinical review contradicts pending disclaimer")
    for field in ("reviewer", "reviewer_qualification", "reviewed_at", "reviewed_content_sha256"):
        if not isinstance(article.get(field), str) or not article[field].strip():
            raise ValueError(f"Incomplete clinical review: {field}")
    if article.get("review_scope") != "full_article":
        raise ValueError("Clinical review must cover full_article")
    if not valid_date(article["reviewed_at"]) or article["reviewed_at"] > today_iso:
        raise ValueError("Invalid or future clinical review date")
    stored = article["reviewed_content_sha256"]
    if not FINGERPRINT.fullmatch(stored) or stored != current_sha256:
        raise ValueError("Clinical review fingerprint is stale; withdraw approval before editing")

def article_headings(body):
    headings = []
    for line in body.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        match = re.match(r"^##[ \t\u3000]+(.+?)$", line.strip(" \t\u3000"))
        if match:
            headings.append(match.group(1))
    return headings

def validate_article(article, sources, article_ids, today_iso, require_summary=False):
    required = {"id", "title", "language", "age_months", "tags", "source_ids",
                "content_type", "review_status", "publish", "updated", "body_markdown"}
    if not required <= article.keys():
        raise ValueError("Missing article metadata: " + ", ".join(sorted(required - article.keys())))
    article_id = article["id"]
    if not isinstance(article_id, str) or not IDENTIFIER.fullmatch(article_id):
        raise ValueError("Invalid article ID")
    if not isinstance(article["title"], str) or not article["title"].strip() or len(article["title"]) > 120:
        raise ValueError("Invalid article title")
    if not isinstance(article["body_markdown"], str) or not article["body_markdown"].strip():
        raise ValueError("Missing article body")
    age = article["age_months"]
    if not isinstance(age, list) or len(age) != 2 or any(type(x) is not int for x in age) or not 0 <= age[0] < age[1] <= 13:
        raise ValueError("Invalid age interval")
    if type(article["publish"]) is not bool or article["review_status"] not in ("needs_clinical_review", "in_review", "reviewed"):
        raise ValueError("Invalid publication/review status")
    if not valid_date(article["updated"]) or article["updated"] > today_iso:
        raise ValueError("Invalid article update date")
    summary = article.get("summary", "")
    if not isinstance(summary, str) or len(summary) > 300 or (require_summary and not summary.strip()):
        raise ValueError("Missing or invalid article summary")
    for field in ("tags", "source_ids"):
        values = article[field]
        if not isinstance(values, list) or not values or any(not isinstance(v, str) or not v for v in values) or len(values) != len(set(values)):
            raise ValueError(f"Invalid {field}")
    for source_id in article["source_ids"]:
        if source_id not in sources:
            raise ValueError(f"Unknown source: {source_id}")
        if sources[source_id].get("retrieval_status") == "blocked":
            raise ValueError(f"Blocked source used: {source_id}")
    for citation in re.findall(r"\[([a-z][a-z0-9_-]*)\](?!\()", article["body_markdown"]):
        if citation not in article["source_ids"] or citation not in sources:
            raise ValueError(f"Unregistered citation: {citation}")
    related = article.get("related_ids", [])
    if (not isinstance(related, list) or len(related) > 3 or
            any(not isinstance(x, str) or x not in article_ids or x == article_id for x in related) or
            len(related) != len(set(related))):
        raise ValueError("Invalid related_ids")
    if "help_heading" in article:
        heading = article["help_heading"]
        if not isinstance(heading, str) or not heading.strip() or article_headings(article["body_markdown"]).count(heading) != 1:
            raise ValueError("help_heading must match one unique H2")
    for url, source_id in re.findall(r"\]\((https?://[^)]+)\)\s*（([a-z][a-z0-9_-]*)；", article["body_markdown"]):
        if source_id not in article["source_ids"] or sources[source_id]["url"] != url:
            raise ValueError(f"Bibliography differs from source registry: {source_id}")
    fingerprint = compute_content_sha256(article, sources)
    validate_clinical_review(article, fingerprint, today_iso)
    return {**article, "content_sha256": fingerprint}
