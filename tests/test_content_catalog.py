import copy
import json
import tempfile
import unittest
from pathlib import Path

from scripts.build_catalog import build_catalog

FIXTURE = json.loads((Path(__file__).parent / "fixtures/review-fingerprints.json").read_text(encoding="utf-8"))


class CatalogTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        (self.root / "content").mkdir()
        (self.root / "sources").mkdir()
        self.sources = copy.deepcopy(FIXTURE["sources"])
        self.meta = {k: v for k, v in FIXTURE["article"].items() if k != "body_markdown"}

    def write(self, body="## 开始\n\n正文 [s1]", **patch):
        meta = {**self.meta, **patch}
        (self.root / "content/a.md").write_text("---\n" + json.dumps(meta, ensure_ascii=False) +
                                               "\n---\n\n" + body + "\n", encoding="utf-8")
        (self.root / "sources/source-register.yml").write_text(json.dumps({"sources": self.sources}),
                                                               encoding="utf-8")

    def build(self):
        return build_catalog(self.root, today_iso="2026-12-07")

    def test_export_has_portable_path_and_fresh_fingerprint(self):
        self.write(content_sha256="0" * 64)
        data = self.build()
        article = data["articles"][0]
        self.assertEqual(article["path"], "content/a.md")
        self.assertNotEqual(article["content_sha256"], "0" * 64)
        self.assertEqual(article["review_status"], "needs_clinical_review")

    def test_all_source_prefixes_are_validated(self):
        self.sources.append({**self.sources[0], "id": "ndcpa-policy"})
        self.write(body="## 开始\n\n结论 [ndcpa-policy]")
        with self.assertRaisesRegex(ValueError, "citation"):
            self.build()
        self.write(body="## 开始\n\n结论 [ndcpa-policy]", source_ids=["s1", "ndcpa-policy"])
        self.assertEqual(len(self.build()["articles"]), 1)

    def test_duplicate_sources_and_unknown_citations_are_rejected(self):
        self.sources.append(copy.deepcopy(self.sources[0]))
        self.write()
        with self.assertRaisesRegex(ValueError, "Duplicate source"):
            self.build()
        self.sources.pop()
        self.write(body="Unknown [not-registered]")
        with self.assertRaisesRegex(ValueError, "citation"):
            self.build()

    def test_related_and_help_heading_constraints(self):
        for related in [["missing"], ["fixture"], ["other", "other"]]:
            with self.subTest(related=related):
                self.write(related_ids=related)
                with self.assertRaises(ValueError):
                    self.build()
        for body, heading in [("## 开始\n正文", "不存在"),
                               ("## 求助\n一\n\n## 求助\n二", "求助")]:
            self.write(body=body, help_heading=heading)
            with self.assertRaises(ValueError):
                self.build()
        self.write(body="## 开始\n正文\n\n## 求助\n联系医生", help_heading="求助")
        self.assertEqual(self.build()["articles"][0]["help_heading"], "求助")

    def test_incomplete_approval_or_unreviewed_publication_is_rejected(self):
        for patch in [{"review_status": "reviewed"}, {"publish": True}]:
            self.write(**patch)
            with self.assertRaises(ValueError):
                self.build()

    def test_invalid_evidence_version_is_rejected(self):
        for value in [0, -1, True, 1.5]:
            self.sources[0]["evidence_version"] = value
            self.write()
            with self.subTest(value=value), self.assertRaises(ValueError):
                self.build()

    def test_default_export_requires_a_nonempty_summary(self):
        for value in [None, '', '   ']:
            meta_before = copy.deepcopy(self.meta)
            if value is None:
                self.meta.pop('summary', None)
            else:
                self.meta['summary'] = value
            self.write()
            with self.subTest(value=value), self.assertRaises(ValueError):
                self.build()
            self.meta = meta_before

    def test_help_heading_uses_the_same_trimmed_h2_as_the_reader(self):
        self.write(body='## 开始\n\n说明\n\n  ## 求助  \n\n正文 [s1]', help_heading='求助')
        self.assertEqual(self.build()['articles'][0]['help_heading'], '求助')

    def test_tracked_website_cache_is_generated_from_the_canonical_source(self):
        (self.root / 'website').mkdir()
        self.write()
        canonical = self.build()
        snapshot = json.loads((self.root / 'website/data/catalog.json').read_text(encoding='utf-8'))
        self.assertEqual(snapshot['articles'][0]['content_sha256'], canonical['articles'][0]['content_sha256'])
        self.assertNotIn('search_text', snapshot['articles'][0])


if __name__ == "__main__":
    unittest.main()

class FinalCatalogRegressions(unittest.TestCase):
    setUp = CatalogTests.setUp
    write = CatalogTests.write
    build = CatalogTests.build
    def test_fullwidth_help_heading(self):
        self.write(body='##　背景\n内容\n\n## 求助\n联系医生 [s1]', help_heading='背景')
        self.assertEqual(self.build()['articles'][0]['help_heading'], '背景')

    def test_all_allowed_source_ids_are_checked(self):
        for identifier in ['s_one', 's']:
            self.sources = [copy.deepcopy(FIXTURE['sources'][0]) | {'id': identifier}]
            self.write(body='正文 [' + identifier + ']', source_ids=[identifier])
            self.assertEqual(len(self.build()['articles']), 1)
            self.write(body='正文 [unknown_id]', source_ids=[identifier])
            with self.assertRaisesRegex(ValueError, 'citation'):
                self.build()
            self.write(body='- [错误](https://example.org/wrong)（' + identifier + '；2026-12-07）', source_ids=[identifier])
            with self.assertRaisesRegex(ValueError, 'Bibliography'):
                self.build()

    def test_source_status_and_upgrade_history_fail_closed(self):
        for patch in [{'retrieval_status': 'blocked '}, {'retrieval_status': 'read', 'original_retrieval_status': 'search_excerpt'}]:
            self.sources = [copy.deepcopy(FIXTURE['sources'][0]) | patch]
            self.write()
            with self.assertRaises(ValueError):
                self.build()
