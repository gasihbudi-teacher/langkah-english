"""Regression tests for the published catalogue's top-level schema contract."""
import json
import unittest
from copy import deepcopy
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]


class CatalogSchemaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.schema = json.loads((ROOT / "data/schemas/catalog.schema.json").read_text(encoding="utf-8"))
        cls.catalog = json.loads((ROOT / "data/catalog.json").read_text(encoding="utf-8"))
        cls.validator = Draft202012Validator(cls.schema)

    def assert_catalog_invalid(self, mutate, path):
        catalog = deepcopy(self.catalog)
        mutate(catalog)
        errors = list(self.validator.iter_errors(catalog))
        self.assertTrue(errors, f"Expected the catalogue mutation at {path} to be rejected")
        self.assertTrue(
            any(list(error.absolute_path)[:len(path)] == path for error in errors),
            f"Expected a schema error at {path}; got: {[list(error.absolute_path) for error in errors]}",
        )

    def test_schema_is_valid_draft_2020_12(self):
        Draft202012Validator.check_schema(self.schema)

    def test_published_catalogue_passes(self):
        self.assertEqual(list(self.validator.iter_errors(self.catalog)), [])

    def test_invalid_top_level_types_are_rejected(self):
        cases = [
            (lambda data: data.__setitem__("schemaVersion", "1"), ["schemaVersion"]),
            (lambda data: data.__setitem__("pathways", {}), ["pathways"]),
            (lambda data: data.__setitem__("grammarLevels", []), ["grammarLevels"]),
            (lambda data: data.__setitem__("readingSkills", {}), ["readingSkills"]),
            (lambda data: data.__setitem__("schoolTopics", []), ["schoolTopics"]),
        ]
        for mutate, path in cases:
            with self.subTest(path=path):
                self.assert_catalog_invalid(mutate, path)

    def test_schema_version_requires_the_supported_integer_version(self):
        for value in (True, "1", 1.5, 2, None):
            with self.subTest(value=value):
                self.assert_catalog_invalid(lambda data, v=value: data.__setitem__("schemaVersion", v), ["schemaVersion"])

    def test_pathways_require_string_ids_and_titles_with_no_extra_fields(self):
        cases = [
            (lambda data: data["pathways"].__setitem__(0, "text-based"), ["pathways", 0]),
            (lambda data: data["pathways"][0].__setitem__("id", 7), ["pathways", 0, "id"]),
            (lambda data: data["pathways"][0].__setitem__("id", "Text Based"), ["pathways", 0, "id"]),
            (lambda data: data["pathways"][0].__setitem__("title", []), ["pathways", 0, "title"]),
            (lambda data: data["pathways"][0].__setitem__("title", "  "), ["pathways", 0, "title"]),
            (lambda data: data["pathways"][0].pop("title"), ["pathways", 0]),
            (lambda data: data["pathways"][0].__setitem__("unexpected", True), ["pathways", 0]),
        ]
        for mutate, path in cases:
            with self.subTest(path=path):
                self.assert_catalog_invalid(mutate, path)

    def test_grammar_levels_require_all_named_arrays_of_nonblank_strings(self):
        cases = [
            (lambda data: data["grammarLevels"].__setitem__("Beginner", "Parts of Speech"), ["grammarLevels", "Beginner"]),
            (lambda data: data["grammarLevels"].__setitem__("Beginner", []), ["grammarLevels", "Beginner"]),
            (lambda data: data["grammarLevels"]["Intermediate"].__setitem__(0, 3), ["grammarLevels", "Intermediate", 0]),
            (lambda data: data["grammarLevels"].pop("Advanced"), ["grammarLevels"]),
            (lambda data: data["grammarLevels"].__setitem__("Expert", ["New topic"]), ["grammarLevels"]),
            (lambda data: data["grammarLevels"]["Advanced"].__setitem__(0, "  "), ["grammarLevels", "Advanced", 0]),
        ]
        for mutate, path in cases:
            with self.subTest(path=path):
                self.assert_catalog_invalid(mutate, path)

    def test_reading_skills_require_unique_nonblank_strings(self):
        cases = [
            (lambda data: data.__setitem__("readingSkills", []), ["readingSkills"]),
            (lambda data: data["readingSkills"].__setitem__(0, False), ["readingSkills", 0]),
            (lambda data: data["readingSkills"].__setitem__(0, "  "), ["readingSkills", 0]),
            (lambda data: data["readingSkills"].append(data["readingSkills"][0]), ["readingSkills"]),
        ]
        for mutate, path in cases:
            with self.subTest(path=path):
                self.assert_catalog_invalid(mutate, path)

    def test_school_topics_require_grade_9_through_12_arrays(self):
        cases = [
            (lambda data: data["schoolTopics"].__setitem__("Grade 9", "Report Text"), ["schoolTopics", "Grade 9"]),
            (lambda data: data["schoolTopics"].__setitem__("Grade 9", []), ["schoolTopics", "Grade 9"]),
            (lambda data: data["schoolTopics"]["Grade 10"].__setitem__(0, None), ["schoolTopics", "Grade 10", 0]),
            (lambda data: data["schoolTopics"].pop("Grade 12"), ["schoolTopics"]),
            (lambda data: data["schoolTopics"].__setitem__("Grade 13", ["New topic"]), ["schoolTopics"]),
        ]
        for mutate, path in cases:
            with self.subTest(path=path):
                self.assert_catalog_invalid(mutate, path)


if __name__ == "__main__":
    unittest.main()
