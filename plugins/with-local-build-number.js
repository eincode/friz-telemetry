// Stamps a fresh build number on every local release build, so
// `./gradlew bundleRelease` and Xcode's Product → Archive never reuse one.
//
// The number is the count of minutes since 2026-01-01 00:00 UTC. It only grows,
// needs no stored state, and fits in Android's versionCode limit (2,100,000,000)
// for ~4,000 years. Debug builds keep the static number from the native project.
//
// Do not change EPOCH: the stores reject a build number lower than one already
// uploaded.
const { withAppBuildGradle, withXcodeProject } = require("expo/config-plugins");

const EPOCH_SECONDS = 1767225600; // 2026-01-01T00:00:00Z
const MARKER = "friz-local-build-number";
const PHASE_NAME = "[Friz] Stamp build number";

const GRADLE_SNIPPET = `
// @generated begin ${MARKER}
// Release builds get a fresh versionCode: minutes since 2026-01-01 UTC.
androidComponents {
    onVariants(selector().withBuildType("release")) { variant ->
        def buildNumber = ((System.currentTimeMillis().intdiv(1000L) - ${EPOCH_SECONDS}L).intdiv(60L)) as int
        variant.outputs.each { output -> output.versionCode.set(buildNumber) }
        println "[friz] ${"$"}{variant.name} versionCode = ${"$"}buildNumber"
    }
}
// @generated end ${MARKER}
`;

const XCODE_SCRIPT = [
  "# Release builds get a fresh CFBundleVersion: minutes since 2026-01-01 UTC.",
  'if [ "$CONFIGURATION" != "Debug" ]; then',
  `  BUILD_NUMBER=$(( ($(date +%s) - ${EPOCH_SECONDS}) / 60 ))`,
  '  /usr/libexec/PlistBuddy -c "Set :CFBundleVersion $BUILD_NUMBER" "${TARGET_BUILD_DIR}/${INFOPLIST_PATH}"',
  '  echo "[friz] CFBundleVersion = $BUILD_NUMBER"',
  "fi",
  "",
].join("\n");

function addGradleSnippet(contents) {
  if (contents.includes(MARKER)) return contents;
  return contents.trimEnd() + "\n" + GRADLE_SNIPPET;
}

function addXcodePhase(project) {
  const phases = project.hash.project.objects.PBXShellScriptBuildPhase ?? {};
  const exists = Object.values(phases).some(
    (phase) => typeof phase === "object" && phase.name === `"${PHASE_NAME}"`,
  );
  if (exists) return project;

  project.addBuildPhase(
    [],
    "PBXShellScriptBuildPhase",
    PHASE_NAME,
    project.getFirstTarget().uuid,
    {
      shellPath: "/bin/sh",
      // pbxproj stores the script as one quoted line; the library escapes the
      // quotes, newlines are ours to escape.
      shellScript: XCODE_SCRIPT.replace(/\n/g, "\\n"),
      // The phase has no outputs, so Xcode would re-run it anyway; saying so
      // explicitly silences the "will be run during every build" warning.
      alwaysOutOfDate: true,
    },
  );
  return project;
}

const withLocalBuildNumber = (config) => {
  config = withAppBuildGradle(config, (cfg) => {
    cfg.modResults.contents = addGradleSnippet(cfg.modResults.contents);
    return cfg;
  });
  config = withXcodeProject(config, (cfg) => {
    cfg.modResults = addXcodePhase(cfg.modResults);
    return cfg;
  });
  return config;
};

module.exports = withLocalBuildNumber;
module.exports.addGradleSnippet = addGradleSnippet;
module.exports.addXcodePhase = addXcodePhase;
