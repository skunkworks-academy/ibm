"""Regression checks for IBM publication script handling."""
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from ibm_site_contract import Document, RUNTIME_FILES, apply_theme, file_name


class ScriptContractTests(unittest.TestCase):
    def render(self, content):
        return apply_theme(
            '<html><head><title>Course</title>' + content +
            '</head><body><main>Lesson</main></body></html>', 'course/index.html',
        )

    def test_legacy_scripts_with_nonstandard_closing_tags(self):
        for close in ("</script>", "</ScRiPt\t\n bar>", "</script/>", '</script title="a>b">'):
            with self.subTest(close=close):
                script = '<SCRIPT data-check="x>y" src="/academy-navigation.js?v=old">' + close
                result = self.render(script + '<meta name="after" content="kept">')
                self.assertNotIn("academy-navigation.js?v=old", result)
                self.assertIn('<meta name="after" content="kept">', result)
                scripts = Document(result).matching("script")
                self.assertCountEqual([file_name(item.get("src")) for item in scripts], RUNTIME_FILES)
                self.assertIn("<h1>Page not found</h1>", apply_theme(script, "db2/404.html"))

    def test_unmanaged_markup_survives_verbatim(self):
        keep = (
            '<!-- <script src="/academy-navigation.js"></script> -->'
            '<script type="application/json">{"label":"</scripture>"}</script>'
            '<script src="course.js?x=1&amp;y=2"></script>'
        )
        result = self.render(keep + '<script data-skunkworks-global-shell>old()</script>')
        self.assertIn(keep, result)
        self.assertNotIn('old()', result)

    def test_malformed_or_unexpected_fragments_fail_closed(self):
        for fragment in ('<script src="/academy-navigation.js">', '<script>unknown()</script>',
                         '<script src="/academy-navigation.js"></script><p>Content</p>'):
            with self.subTest(fragment=fragment), self.assertRaises(ValueError):
                apply_theme(fragment, 'wm646/index.html')
        with self.assertRaises(ValueError):
            self.render('<script src="/academy-navigation.js">unfinished')

    def test_404_keeps_its_head_and_body_after_navigation_replacement(self):
        path = Path(__file__).resolve().parents[1] / "404.html"
        result = apply_theme(path.read_text(encoding="utf-8"), "404.html")
        self.assertEqual(result.count("</head>"), 1)
        self.assertIn("<h1>Page not found.</h1>", result)
        self.assertNotIn("academy-navigation.js?", result)

    def test_existing_navigation_stubs_still_get_fallback_content(self):
        for route in ('wm646/index.html', 'wm666/index.html', 'db2/404.html'):
            page = Path(__file__).resolve().parents[1] / route
            result = apply_theme(page.read_text(encoding="utf-8"), route)
            self.assertIn('id="ibm-learning"', result)
            self.assertNotIn("academy-navigation.js?", result)


if __name__ == "__main__":
    unittest.main()
