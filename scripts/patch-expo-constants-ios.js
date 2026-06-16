const fs = require("fs");
const path = require("path");

const configScriptPath = path.join(
  __dirname,
  "..",
  "node_modules",
  "expo-constants",
  "scripts",
  "get-app-config-ios.sh",
);
const podspecPath = path.join(
  __dirname,
  "..",
  "node_modules",
  "expo-constants",
  "ios",
  "EXConstants.podspec",
);

function replaceInFile(filePath, replacements) {
  if (!fs.existsSync(filePath)) {
    return false;
  }

  const source = fs.readFileSync(filePath, "utf8");
  const patched = replacements.reduce(
    (result, [search, replacement]) => result.replace(search, replacement),
    source,
  );

  if (patched !== source) {
    fs.writeFileSync(filePath, patched);
    return true;
  }

  return false;
}

const changedConfigScript = replaceInFile(configScriptPath, [
  [
    "PROJECT_DIR_BASENAME=$(basename $PROJECT_DIR)",
    'PROJECT_DIR_BASENAME=$(basename "$PROJECT_DIR")',
  ],
]);
const changedPodspec = replaceInFile(podspecPath, [
  [
    ':script => "bash -l -c \\"#{env_vars}$PODS_TARGET_SRCROOT/../scripts/get-app-config-ios.sh\\""',
    ':script => "#{env_vars}bash -l \\"$PODS_TARGET_SRCROOT/../scripts/get-app-config-ios.sh\\""',
  ],
]);

if (changedConfigScript || changedPodspec) {
  console.log("Patched expo-constants iOS config script for project paths with spaces.");
}
