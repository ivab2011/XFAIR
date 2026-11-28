"""Offline regression checks for the portal-to-Python handoff."""

import hashlib
import json
import unittest
from pathlib import Path
from unittest.mock import patch

from components.assess_package import assess_package

ROOT = Path(__file__).resolve().parents[1]


class PortalPackageTests(unittest.TestCase):
    def setUp(self):
        self.raw = (ROOT / "web/examples/T1-after.json").read_bytes()
        self.saved = json.loads((ROOT / "web/examples/T1-after-result.json").read_bytes())

    @patch("components.assess_package.check_evidence_text")
    def test_replay_recorded_model_output(self, model):
        model.return_value = self.saved["model"]
        result = assess_package(self.raw)
        self.assertEqual(result["package_sha256"], hashlib.sha256(self.raw).hexdigest())
        self.assertEqual(result["charter_version"], 1)
        self.assertEqual(result["decision"], self.saved["decision"])
        self.assertEqual(result["verified"], self.saved["verified"])

    @patch("components.assess_package.check_evidence_text")
    def test_modified_original_is_rejected_before_model_call(self, model):
        package = json.loads(self.raw)
        package["evidence"][0]["originalBase64"] = "YWx0ZXJlZA=="
        with self.assertRaisesRegex(ValueError, "SHA-256"):
            assess_package(json.dumps(package).encode())
        model.assert_not_called()

    @patch("components.assess_package.check_evidence_text")
    def test_modified_excerpt_is_rejected_before_model_call(self, model):
        package = json.loads(self.raw)
        package["evidence"][0]["excerpt"] = "Text that is absent from the original."
        with self.assertRaisesRegex(ValueError, "does not match the original text"):
            assess_package(json.dumps(package).encode())
        model.assert_not_called()


if __name__ == "__main__":
    unittest.main()
