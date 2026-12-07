# .github/wporg-extra.sh: this plugin's own rules for bpl-wporg-ci (bash, optional).
# Sourced after the shared checks. Available helpers:
#   report <error|warning> <rule-id> <message> <perl-regex> <git-pathspecs...>   (extra_source)
#   report <error|warning> <rule-id> <message> <grep -E regex> <file-globs...>   (extra_build)
#   guard <file> <perl-regex> <message>    error when a fix's code is gone from the file (extra_source)
#   annotate <error|warning> <file> <line> <message>
# Variables: SLUG, MAIN_FILE, TEXT_DOMAIN, OWN_PHP, JS_SRC; in extra_build also DIR (the build).

# Checks on the git checkout.
extra_source() {
	# Regression guards: one line per fixed bug, so it never comes back.
	# guard inc/Admin.php 'check_ajax_referer\(\s*.myp_save' "settings save lost its nonce check (1.2.1)"

	# 2.3.1 (53b060a, reported by Vaibhav Narkhede): download permission, time-limited links, CSV export.
	guard includes/features/class-bplde-rest.php 'if\s*\(\s*!\s*\\?BPLDE\\Helper\\Functions::can_read_document\(\s*\$document_id\s*\)\s*\)' "REST download lost its per-document read check (2.3.1)"
	guard includes/features/class-bplde-rest.php 'Functions::verify_download_token\(\s*\$nonce\s*,\s*\$document_id\s*\)' "REST download lost its signed, expiring token check (2.3.1)"
	guard includes/features/class-bplde-ajaxcall.php 'check_ajax_referer\(\s*.de_track_download_nonce' "de_track_download lost its nonce check (2.3.1)"
	guard includes/features/class-bplde-ajaxcall.php '\$document_id\s*>\s*0\s*&&\s*Functions::can_read_document\(\s*\$document_id\s*\)' "de_track_download issues a download token without checking the document is readable (2.3.1)"
	guard includes/features/class-bplde-ajaxcall.php '\$token\s*=\s*Functions::create_download_token\(\s*\$document_id' "de_track_download went back to a non-expiring download token (2.3.1)"
	guard includes/features/class-bplde-ajaxcall.php 'fputcsv\(\s*\$output\s*,\s*array_map\(\s*\[\s*Functions::class\s*,\s*.escape_csv_field' "leads CSV export lost formula-injection escaping (2.3.1)"
	guard includes/admin/class-bplde-leads-page.php 'fputcsv\(\s*\$output\s*,\s*array_map\(\s*\[\s*.\\?BPLDE\\Helper\\Functions.\s*,\s*.escape_csv_field' "leads page CSV export lost formula-injection escaping (2.3.1)"

	# 2.5.1 (480036b, Patchstack, reported by daroo): reflected XSS through the Flipbook/Slider pdf source.
	guard assets/dflip/js/dflip.js 'isSafeURL:\s*function\s+isSafeURL\(' "dflip lost its safe-URL filter (2.5.1 XSS)"
	guard assets/dflip/js/dflip.js 'if\s*\(\s*!controls_utils\.isSafeURL\(pdf\)\)\s*return\s+null' "dflip loads a pdf source without the safe-URL check (2.5.1 XSS)"
	guard assets/dflip/js/dflip.js 'showDownloadControl\s*===\s*true\s*&&\s*controls_utils\.isSafeURL\(app\.options\.source\)' "dflip download button takes an unchecked source URL (2.5.1 XSS)"
	guard assets/dflip/js/dflip.js 'showPrintControl\s*===\s*true.*controls_utils\.isSafeURL\(app\.options\.source\)' "dflip print button takes an unchecked source URL (2.5.1 XSS)"
	guard assets/dflip/js/dflip.js 'provider_utils\.escapeHTML\(fileName\)' "dflip error message prints the file name unescaped (2.5.1 XSS)"
	guard assets/dflip/js/dflip.min.js 'isSafeURL' "the shipped dflip.min.js lost the 2.5.1 safe-URL fix"
	guard src/blocks/document-embed/render.php '\$attributes\[.documentSource.\]\[.doc.\]\s*=\s*\\?BPLDE\\Helper\\Functions::safe_doc_url\(' "document-embed render passes an unfiltered document URL (2.5.1 XSS)"
}

# Checks on the built plugin.
extra_build() {
	:
}
