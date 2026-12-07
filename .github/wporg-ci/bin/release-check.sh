#!/usr/bin/env bash
# Release checks, run on the repo (not the build): is this a release, and is it ready to tag?
#
#   release-check.sh --config <conf> [options] <plugin-repo>
#     --detect            only print "true" when this change is a release, "false" when not
#     --base <ref>        the commit this change starts from (PR base, or the commit before a push)
#     --head-branch <b>   the branch being merged (pull requests) or pushed
#     --target <b>        the branch it merges into (pull requests)
#     --tag <vX.Y.Z>      the tag being pushed
#
# Every pull request gets the git-flow check. A change is a release when it pushes a v* tag, merges a release/* or hotfix/* branch into the release
# branch, or changes the plugin's Version. Git flow (only when the repo has a develop branch):
#   feature/*, security/*, fix/*  -> develop          (full checks)
#   release/X.Y.Z                 -> main             (full checks + these release checks)
#   hotfix/X.Y.Z                  -> main             (full checks + these release checks)
#   main                          -> develop          (the back-merge after a release)
# Branch names come from DEVELOP_BRANCH (default develop) and RELEASE_BRANCH (default: the repo's default branch).
# Exit 1 on any error. Prints GitHub annotations when GITHUB_ACTIONS is set.

set -uo pipefail
. "$(dirname "$0")/lib.sh"

CONF="" BASE="" HEAD_BRANCH="" TARGET="" TAG="" DETECT=false
while [ $# -gt 1 ]; do
	case "$1" in
		--config) CONF="$2"; shift 2 ;;
		--base) BASE="$2"; shift 2 ;;
		--head-branch) HEAD_BRANCH="$2"; shift 2 ;;
		--target) TARGET="$2"; shift 2 ;;
		--tag) TAG="$2"; shift 2 ;;
		--detect) DETECT=true; shift ;;
		*) echo "unknown option $1" >&2; exit 2 ;;
	esac
done
REPO="$(cd "${1:?usage: release-check.sh --config <conf> [options] <plugin-repo>}" && pwd)"
cd "$REPO" || exit 2
load_config "$CONF" "$REPO"
README="readme.txt"; [ -f "$README" ] || README="README.txt"

DEVELOP="${DEVELOP_BRANCH:-develop}"
MAIN_BRANCH="${RELEASE_BRANCH:-}"
[ -n "$MAIN_BRANCH" ] || MAIN_BRANCH=$(git symbolic-ref -q --short refs/remotes/origin/HEAD 2>/dev/null | sed 's|^origin/||')
[ -n "$MAIN_BRANCH" ] || MAIN_BRANCH=main
TAG="${TAG#refs/tags/}"

version_at() { # <ref>: the plugin's Version at that commit (empty when unknown)
	git show "$1:$MAIN_FILE" 2>/dev/null | grep -m1 -iE '^[[:space:]*#@]*Version:' | sed -E 's/.*Version:[[:space:]]*//I' | tr -d '\r '
}
newer() { # a b: true when a is a higher version than b
	[ "$1" != "$2" ] && [ "$(printf '%s\n%s\n' "$1" "$2" | sort -V | tail -1)" = "$1" ]
}
is_release_branch() { case "$1" in release/*|hotfix/*) return 0 ;; esac; return 1; }
has_develop() { git rev-parse -q --verify "refs/remotes/origin/$DEVELOP" >/dev/null || git rev-parse -q --verify "refs/heads/$DEVELOP" >/dev/null; }

version=$(field "$MAIN_FILE" 'Version')
base_version=""
[ -n "$BASE" ] && base_version=$(version_at "$BASE")

# A pull request is a release only when it merges into the release branch: the back-merge of main into
# develop, or a release branch merged into develop, is not.
is_release=false
if [[ "$TAG" == v* ]]; then is_release=true
elif [ -n "$TARGET" ]; then
	if [ "$TARGET" = "$MAIN_BRANCH" ] && { is_release_branch "$HEAD_BRANCH" || { [ -n "$base_version" ] && [ "$base_version" != "$version" ]; }; }; then is_release=true; fi
elif is_release_branch "$HEAD_BRANCH"; then is_release=true
elif [ -n "$base_version" ] && [ -n "$version" ] && [ "$base_version" != "$version" ]; then is_release=true
fi
if $DETECT; then echo "$is_release"; exit 0; fi

SUMMARY=()
row() { SUMMARY+=("| $1 | $2 |"); } # result check
check() { # rule-id description errors-before warnings-before
	if [ "$ERRORS" -gt "$3" ]; then row "❌" "$2"; elif [ "$WARNINGS" -gt "${4:-$WARNINGS}" ]; then row "⚠️" "$2"; else row "✅" "$2"; fi
}

section "Git flow"
e=$ERRORS w=$WARNINGS
if [ -n "$TARGET" ] && has_develop && ! rule_off git-flow; then
	if [ "$TARGET" = "$MAIN_BRANCH" ] && ! is_release_branch "$HEAD_BRANCH" && [ "$HEAD_BRANCH" != "$DEVELOP" ]; then
		annotate error "$MAIN_FILE" 1 "$HEAD_BRANCH merges into $MAIN_BRANCH: only release/X.Y.Z and hotfix/X.Y.Z branches do. Open this pull request against $DEVELOP [git-flow]"
	elif [ "$TARGET" = "$MAIN_BRANCH" ] && [ "$HEAD_BRANCH" = "$DEVELOP" ]; then
		annotate error "$MAIN_FILE" 1 "$DEVELOP merges into $MAIN_BRANCH directly: branch release/X.Y.Z from $DEVELOP, bump the version there and open the pull request from it [git-flow]"
	elif [ "$TARGET" = "$DEVELOP" ] && [ -n "$base_version" ] && [ "$base_version" != "$version" ] && ! is_release_branch "$HEAD_BRANCH" && [ "$HEAD_BRANCH" != "$MAIN_BRANCH" ]; then
		annotate warning "$MAIN_FILE" 1 "$HEAD_BRANCH changes the version ($base_version → $version): version bumps belong in release/X.Y.Z [git-flow]"
	fi
fi
if is_release_branch "$HEAD_BRANCH" && ! rule_off release-branch; then
	named="${HEAD_BRANCH#*/}"
	if [[ "$named" =~ ^v?[0-9]+(\.[0-9]+)+$ ]] && [ "${named#v}" != "$version" ]; then
		annotate error "$MAIN_FILE" 1 "Branch $HEAD_BRANCH releases ${named#v}, but the plugin Version is $version [release-branch]"
	fi
fi
[ -n "$TARGET" ] && check git-flow "Branch $HEAD_BRANCH → $TARGET follows git flow" "$e" "$w"

if ! $is_release; then
	row "➖" "Not a release: version, tag and changelog are checked on release/*, hotfix/* and version changes into $MAIN_BRANCH"
	if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
		{ echo "### Git flow"; echo; echo "| | Check |"; echo "|---|---|"; printf '%s\n' ${SUMMARY[@]+"${SUMMARY[@]}"}; } >> "$GITHUB_STEP_SUMMARY"
	fi
	printf '%s\n' ${SUMMARY[@]+"${SUMMARY[@]}"}
	finish release-check
	exit $?
fi

section "Version"
e=$ERRORS w=$WARNINGS
if [ -z "$version" ]; then
	annotate error "$MAIN_FILE" 1 "Plugin header has no Version [release-version]"
elif ! [[ "$version" =~ ^[0-9]+\.[0-9]+(\.[0-9]+)?$ ]]; then
	annotate error "$MAIN_FILE" 1 "Version $version is not X.Y or X.Y.Z (wp.org and version_compare need plain numbers) [release-version]"
fi
if [ -n "$base_version" ] && [ -n "$version" ] && ! newer "$version" "$base_version"; then
	annotate error "$MAIN_FILE" 1 "Version $version is not higher than $base_version on the base branch: bump it for the release [release-version]"
fi
stable=$(field "$README" 'Stable tag')
[ "$stable" = "$version" ] || annotate error "$README" 1 "Stable tag ($stable) differs from Version ($version) [release-version]"
if [ -n "$VERSION_CONSTANT" ]; then
	constants=$(grep -oE "define\([[:space:]]*['\"]$VERSION_CONSTANT['\"][^;]*" "$MAIN_FILE" | grep -oE "['\"][0-9]+(\.[0-9]+)+[^'\"]*['\"]" | tr -d "'\"" | sort -u)
	for c in $constants; do
		[ "$c" = "$version" ] || annotate error "$MAIN_FILE" 1 "$VERSION_CONSTANT ($c) differs from Version ($version) [release-version]"
	done
fi
for f in package.json composer.json; do
	[ -f "$f" ] || continue
	v=$(grep -m1 -oE '"version"[[:space:]]*:[[:space:]]*"[^"]+"' "$f" | sed -E 's/.*"([^"]+)"$/\1/')
	[ -z "$v" ] || [ "$v" = "$version" ] || annotate warning "$f" 1 "$f version ($v) differs from Version ($version) [release-version]"
done
check release-version "Version $version${base_version:+ is above $base_version and} matches in the header, $VERSION_CONSTANT and Stable tag" "$e" "$w"

section "Tags"
e=$ERRORS w=$WARNINGS
newest=$(git tag -l 'v[0-9]*' | sed 's/^v//' | grep -E '^[0-9]+(\.[0-9]+)*$' | sort -V | tail -1)
if [[ "$TAG" == v* ]]; then
	[ "$TAG" = "v$version" ] || annotate error "$MAIN_FILE" 1 "Tag $TAG does not match the plugin Version $version [release-tag]"
	if git rev-parse -q --verify "refs/remotes/origin/$MAIN_BRANCH" >/dev/null && ! git merge-base --is-ancestor HEAD "origin/$MAIN_BRANCH"; then
		annotate warning "$MAIN_FILE" 1 "Tag $TAG is not on $MAIN_BRANCH: tag the merge commit of the release pull request [release-tag]"
	fi
elif [ -n "$version" ]; then
	git rev-parse -q --verify "refs/tags/v$version" >/dev/null && annotate error "$MAIN_FILE" 1 "Tag v$version already exists: this release needs a new version [release-tag]"
	[ -z "$newest" ] || newer "$version" "$newest" || [ "$version" = "$newest" ] || annotate error "$MAIN_FILE" 1 "Version $version is lower than the newest tag v$newest [release-tag]"
fi
check release-tag "Tag v$version: new and above the newest tag${newest:+ (v$newest)}" "$e" "$w"

section "Changelog"
e=$ERRORS w=$WARNINGS
entry=$(awk -v v="$version" '
	/^==[[:space:]]*Changelog[[:space:]]*==/ { in_log = 1; next }
	in_log && /^==[^=]/ { exit }
	in_log && /^=[^=]/ { if (found) exit; line = $0; gsub(/[=*]/, " ", line); if (index(" " line " ", " " v " ") || line ~ "(^|[^0-9.])" v "([^0-9.]|$)") { found = 1; next } }
	found && /^[[:space:]]*[*-]/ { n++ }
	END { if (found) print n + 0; else print "none" }' "$README")
if [ "$entry" = none ]; then
	annotate error "$README" 1 "== Changelog == has no entry for $version (= $version - $(date +%Y-%m-%d) = followed by * lines) [changelog]"
elif [ "$entry" -eq 0 ]; then
	annotate error "$README" 1 "The changelog entry for $version lists no changes (add * lines) [changelog]"
fi
check changelog "Changelog entry for $version" "$e" "$w"

section "Translations template"
e=$ERRORS w=$WARNINGS
for pot in languages/*.pot; do
	[ -f "$pot" ] || continue
	pv=$(grep -m1 -oE 'Project-Id-Version: [^"\\]*' "$pot" | sed -E 's/.* ([0-9][0-9.]*)$/\1/')
	[ -z "$pv" ] || [ "$pv" = "$version" ] || annotate warning "$pot" 1 "$pot is from $pv: regenerate it for $version so translators get the new strings [pot-version]"
done
check pot-version "Translation template regenerated" "$e" "$w"

if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
	{
		echo "### Release ${version:-?}${base_version:+ (from $base_version)}"
		echo
		echo "| | Check |"
		echo "|---|---|"
		printf '%s\n' ${SUMMARY[@]+"${SUMMARY[@]}"}
		echo
		echo "The full checks (wp.org rules, Plugin Check, clean install) are the other jobs of this run."
		echo
		echo "After the merge: tag the merge commit \`v$version\` on $MAIN_BRANCH, wait for the tag's run to go green, copy it to SVN, then merge $MAIN_BRANCH back into $DEVELOP."
	} >> "$GITHUB_STEP_SUMMARY"
fi
printf '%s\n' ${SUMMARY[@]+"${SUMMARY[@]}"}
finish release-check
