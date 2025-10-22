import { ConfigPlugin, withAndroidManifest } from 'expo/config-plugins';

const withGoogleFit: ConfigPlugin = (config) => {
  return withAndroidManifest(config, (configWithManifest) => {
    const manifest = configWithManifest.modResults;
    manifest.manifest = manifest.manifest || {};
    const application = manifest.manifest.application?.[0];
    if (application) {
      application['meta-data'] = application['meta-data'] || [];
      application['meta-data'].push({
        $: {
          'android:name': 'com.google.android.gms.version',
          'android:value': '@integer/google_play_services_version'
        }
      });
    }

    manifest.manifest.usesPermission = manifest.manifest.usesPermission || [];
    const permissions = [
      'android.permission.ACTIVITY_RECOGNITION',
      'android.permission.ACCESS_FINE_LOCATION'
    ];
    permissions.forEach((permission) => {
      if (!manifest.manifest.usesPermission!.find((entry) => entry.$['android:name'] === permission)) {
        manifest.manifest.usesPermission!.push({ $: { 'android:name': permission } });
      }
    });

    return configWithManifest;
  });
};

export default withGoogleFit;
