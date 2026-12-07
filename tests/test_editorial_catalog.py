import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def articles():
    result = []
    for path in (ROOT / "content").rglob("*.md"):
        text = path.read_text(encoding="utf-8")
        if not text.startswith("---\n"):
            continue
        _, raw, body = text.split("---", 2)
        result.append((json.loads(raw), body))
    return result

class EditorialStructureTests(unittest.TestCase):
    def test_all_existing_articles_have_distinct_useful_summaries(self):
        items = articles()
        self.assertTrue(items)
        summaries = [meta.get("summary", "").strip() for meta, _ in items]
        self.assertTrue(all(summaries), "Each article needs its own summary")
        self.assertEqual(len(set(summaries)), len(summaries))
        self.assertTrue(all(len(summary) <= 300 for summary in summaries))

    def test_monthly_actions_precede_related_reading_and_are_not_identical(self):
        months = [(meta, body) for meta, body in articles() if meta["id"].startswith("month-")]
        self.assertTrue(months)
        actions = []
        for meta, body in months:
            match = re.search(r"^## 今天一件事\n([\s\S]*?)(?=\n## |\Z)", body, re.MULTILINE)
            self.assertIsNotNone(match, meta["id"])
            actions.append(match.group(1).strip())
            self.assertLess(body.index("## 今天一件事"), body.index("## 继续阅读"), meta["id"])
            after = body.split("## 继续阅读", 1)[1].split("## 来源与适用边界", 1)[0]
            self.assertNotRegex(after, r"(?m)^## ", meta["id"])
        self.assertEqual(len(set(actions)), len(months))

    def test_reader_copy_contains_no_website_production_instructions(self):
        for meta, body in articles():
            self.assertNotRegex(body, r"网站应|给网站的展示要求", meta["id"])

if __name__ == "__main__":
    unittest.main()

class EditorialGrowthRegression(unittest.TestCase):
    def test_a_new_compliant_private_draft_does_not_break_quality_checks(self):
        from unittest.mock import patch
        items = articles(); meta, body = items[0]; added = ({**meta, 'id': 'new-private-draft', 'summary': '新增草稿的独立摘要。', 'publish': False}, body)
        with patch(__name__ + '.articles', return_value=items + [added]):
            EditorialStructureTests('test_all_existing_articles_have_distinct_useful_summaries').test_all_existing_articles_have_distinct_useful_summaries()
