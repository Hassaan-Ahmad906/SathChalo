const { withProjectBuildGradle } = require('expo/config-plugins');

const applyWindowsNativeBuild = "apply from: file('../scripts/windows-native-build.gradle')";
const expoRootPlugin = /^apply plugin: ["']expo-root-project["']/m;

module.exports = function withWindowsNativeBuild(config) {
  return withProjectBuildGradle(config, (project) => {
    const gradle = project.modResults;
    if (gradle.language !== 'groovy') {
      throw new Error('The Windows native build config expects an Expo Groovy build.gradle.');
    }
    if (!gradle.contents.includes(applyWindowsNativeBuild)) {
      if (!expoRootPlugin.test(gradle.contents)) {
        throw new Error('The Expo root-project Gradle plugin was not found.');
      }
      gradle.contents = gradle.contents.replace(expoRootPlugin, (line) => `${applyWindowsNativeBuild}\n\n${line}`);
    }
    return project;
  });
};
