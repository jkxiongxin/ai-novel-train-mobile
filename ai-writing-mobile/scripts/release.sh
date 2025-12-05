#!/usr/bin/env bash
set -euo pipefail

# release.sh - local helper to tag, create a GitHub release and upload an APK
# Usage: ./scripts/release.sh v1.0.0-alpha [debug|release]

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ANDROID_DIR="$ROOT_DIR/android"
APK_DIR_DEBUG="$ANDROID_DIR/app/build/outputs/apk/debug"
APK_DIR_RELEASE="$ANDROID_DIR/app/build/outputs/apk/release"

VERSION="${1:-v1.0.0-alpha}"
BUILD_TYPE="${2:-debug}"

echo "Preparing release: $VERSION (build type: $BUILD_TYPE)"

if ! command -v gh >/dev/null 2>&1; then
  echo "ERROR: GitHub CLI (gh) is required. Install from https://cli.github.com/ and authenticate: gh auth login"
  exit 1
fi

pushd "$ANDROID_DIR" >/dev/null

if [ "$BUILD_TYPE" = "debug" ]; then
  echo "Building debug APK..."
  ./gradlew :app:assembleDebug -x lint
  APK_FILE=$(ls -t "$APK_DIR_DEBUG"/*.apk 2>/dev/null | head -n1 || true)
else
  echo "Building release APK... (make sure signing config is present)"
  ./gradlew :app:assembleRelease -x lint
  APK_FILE=$(ls -t "$APK_DIR_RELEASE"/*.apk 2>/dev/null | head -n1 || true)
fi

if [ -z "${APK_FILE:-}" ] || [ ! -f "$APK_FILE" ]; then
  echo "ERROR: no APK found in expected directory. Looked under debug: $APK_DIR_DEBUG and release: $APK_DIR_RELEASE"
  popd >/dev/null
  exit 2
fi

echo "Found APK: $APK_FILE"

popd >/dev/null

# Create annotated git tag and push
if git rev-parse "$VERSION" >/dev/null 2>&1; then
  echo "Tag $VERSION already exists locally"
else
  echo "Creating tag $VERSION"
  git tag -a "$VERSION" -m "Release $VERSION"
  git push origin "$VERSION"
fi

# Create GitHub release (or update), attach APK
REPO_ROOT="$ROOT_DIR"

echo "Creating/updating GitHub release $VERSION ..."
gh release view "$VERSION" >/dev/null 2>&1 || {
  gh release create "$VERSION" "$APK_FILE" --title "$VERSION" --notes "Automated release: $VERSION"
  echo "Release created and APK uploaded"
  exit 0
}

# If release exists, upload the asset (will add a second asset but won't replace)
gh release upload "$VERSION" "$APK_FILE" --clobber || true
echo "Release already existed — uploaded APK as an additional asset (or replaced with --clobber)."
