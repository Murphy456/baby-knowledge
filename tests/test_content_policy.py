import copy
import json
import unittest
from pathlib import Path

from scripts.content_policy import compute_content_sha256, validate_clinical_review

FIXTURE = json.loads((Path(__file__).parent / "fixtures/review-fingerprints.json").read_text(encoding="utf-8"))


class ReviewPolicyTests(unittest.TestCase):
    def setUp(self):
        self.article = copy.deepcopy(FIXTURE["article"])
        self.sources = {s["id"]: copy.deepcopy(s) for s in FIXTURE["sources"]}

    def signed(self):
        return {**self.article, "review_status": "reviewed", "reviewer": "Test reviewer",
                "reviewer_qualification": "Test fixture only", "reviewed_at": "2026-12-07",
                "review_scope": "full_article",
                "reviewed_content_sha256": compute_content_sha256(self.article, self.sources)}

    def test_fixed_unicode_fingerprint_and_normalized_order(self):
        expected = FIXTURE["expected_sha256"]
        self.assertEqual(compute_content_sha256(self.article, self.sources), expected)
        self.article["body_markdown"] = "  中文正文\r\n第二行\n"
        self.article["tags"].reverse()
        self.assertEqual(compute_content_sha256(self.article, self.sources), expected)

    def test_content_or_evidence_change_invalidates_review(self):
        signed = self.signed()
        for field, value in [("body_markdown", "改后的内容"), ("summary", "另一个用途"),
                             ("age_months", [1, 13]), ("help_heading", "求助"),
                             ("related_ids", ["other"])]:
            with self.subTest(field=field):
                changed = {**signed, field: value}
                current = compute_content_sha256(changed, self.sources)
                self.assertNotEqual(current, signed["reviewed_content_sha256"])
                with self.assertRaises(ValueError):
                    validate_clinical_review(changed, current, "2026-12-07")
        for field, value in [("evidence_version", 2), ("region", "GB"),
                             ("url", "https://example.org/revised")]:
            with self.subTest(source_field=field):
                sources = copy.deepcopy(self.sources)
                sources["s1"][field] = value
                current = compute_content_sha256(signed, sources)
                with self.assertRaises(ValueError):
                    validate_clinical_review(signed, current, "2026-12-07")

    def test_review_requires_complete_record(self):
        signed = self.signed()
        current = compute_content_sha256(signed, self.sources)
        validate_clinical_review(signed, current, "2026-12-07")
        for field in ["reviewer", "reviewer_qualification", "reviewed_at",
                      "review_scope", "reviewed_content_sha256"]:
            with self.subTest(field=field):
                changed = {**signed, field: ""}
                with self.assertRaises(ValueError):
                    validate_clinical_review(changed, current, "2026-12-07")
        for scope in ["partial", "ai_review"]:
            with self.assertRaises(ValueError):
                validate_clinical_review({**signed, "review_scope": scope}, current, "2026-12-07")

    def test_review_rejects_future_and_invalid_dates(self):
        signed = self.signed()
        for date in ["2026-02-30", "2026-13-01", "2026-12-08", "2026-2-03"]:
            with self.subTest(date=date), self.assertRaises(ValueError):
                validate_clinical_review({**signed, "reviewed_at": date},
                                         signed["reviewed_content_sha256"], "2026-12-07")

    def test_pending_article_needs_no_fictional_approval(self):
        validate_clinical_review(self.article, compute_content_sha256(self.article, self.sources), "2026-12-07")

    def test_read_dates_do_not_change_medical_fingerprint(self):
        expected = compute_content_sha256(self.article, self.sources)
        self.sources["s1"]["verified_at"] = "2026-12-07"
        self.sources["s1"]["accessed"] = "2026-12-06"
        self.sources["s1"]["title"] = "Corrected display title"
        self.assertEqual(compute_content_sha256(self.article, self.sources), expected)


if __name__ == "__main__":
    unittest.main()

class FinalReviewRegressions(unittest.TestCase):
    def test_shared_unicode_variants(self):
        for variant in FIXTURE['variants']:
            with self.subTest(name=variant['name']):
                self.assertEqual(compute_content_sha256({**FIXTURE['article'], **variant['patch']}, {s['id']: s for s in FIXTURE['sources']}), variant['expected_sha256'])

    def test_pending_disclaimer_is_incompatible_with_approval(self):
        a = ReviewPolicyTests(); a.setUp(); signed = a.signed(); signed['body_markdown'] = '本文尚未经专业审校。'
        fingerprint = compute_content_sha256(signed, a.sources); signed['reviewed_content_sha256'] = fingerprint
        with self.assertRaises(ValueError):
            validate_clinical_review(signed, fingerprint, '2026-12-07')
