const { withAndroidStyles, withDangerousMod } = require('expo/config-plugins');
const { mkdir, writeFile, copyFile } = require('node:fs/promises');
const path = require('node:path');

// Native launch precedes React rendering. Keep both stages on the same canvas.
module.exports = function withBrandedLaunch(config) {
  config = withAndroidStyles(config, project => {
    for (const [name, resource] of [
      ['AppTheme', '@color/sathchalo_launch_background'],
      ['Theme.App.SplashScreen', '@drawable/sathchalo_launch_background'],
    ]) {
      const style = project.modResults.resources.style.find(item => item.$.name === name);
      if (!style) throw new Error(`Expected Android theme ${name} is missing.`);
      style.item = (style.item ?? []).filter(item => item.$.name !== 'android:windowBackground');
      style.item.push({ $: { name: 'android:windowBackground' }, _: resource });
    }
    return project;
  });
  return withDangerousMod(config, ['android', async project => {
    const res = path.join(project.modRequest.platformProjectRoot, 'app/src/main/res');
    for (const folder of ['values', 'values-v31', 'drawable', 'drawable-nodpi']) {
      await mkdir(path.join(res, folder), { recursive: true });
    }
    await copyFile(
      path.join(project.modRequest.projectRoot, 'assets/branding/sathchalo/forward-app-icon.png'),
      path.join(res, 'drawable-nodpi/sathchalo_launch_mark.png'),
    );
    await writeFile(path.join(res, 'values/sathchalo_launch.xml'),
      '<resources><color name="sathchalo_launch_background">#070E0C</color></resources>\n');
    // Android 7–11: complete, centered artwork, with explicit bounds.
    await writeFile(path.join(res, 'drawable/sathchalo_launch_background.xml'), `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item android:drawable="@color/sathchalo_launch_background" />
  <item android:width="96dp" android:height="96dp" android:gravity="center" android:drawable="@drawable/sathchalo_launch_mark" />
</layer-list>\n`);
    // Android 12+: the system launch screen uses our mark, never the template.
    await writeFile(path.join(res, 'values-v31/sathchalo_launch_styles.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <style name="Theme.App.SplashScreen" parent="AppTheme">
    <item name="android:windowBackground">@drawable/sathchalo_launch_background</item>
    <item name="android:windowSplashScreenBackground">@color/sathchalo_launch_background</item>
    <item name="android:windowSplashScreenAnimatedIcon">@drawable/sathchalo_launch_mark</item>
    <item name="android:windowSplashScreenIconBackgroundColor">@color/sathchalo_launch_background</item>
  </style>
</resources>\n`);
    return project;
  }]);
};
