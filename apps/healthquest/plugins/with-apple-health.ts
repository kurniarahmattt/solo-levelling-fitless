import { ConfigPlugin, withInfoPlist } from 'expo/config-plugins';

const SHARE_MESSAGE = 'HealthQuest reads your health metrics to create daily quests.';
const UPDATE_MESSAGE = 'HealthQuest stores your achievements to keep your streak alive.';
const KIT_MESSAGE = 'HealthQuest uses HealthKit to tailor challenges for you.';

const withAppleHealth: ConfigPlugin = (config) => {
  return withInfoPlist(config, (configWithInfoPlist) => {
    const infoPlist = configWithInfoPlist.modResults;

    infoPlist.NSHealthShareUsageDescription =
      infoPlist.NSHealthShareUsageDescription || SHARE_MESSAGE;
    infoPlist.NSHealthUpdateUsageDescription =
      infoPlist.NSHealthUpdateUsageDescription || UPDATE_MESSAGE;
    infoPlist.NSHealthKitUsageDescription = infoPlist.NSHealthKitUsageDescription || KIT_MESSAGE;

    const backgroundModes = new Set<string>(
      Array.isArray(infoPlist.UIBackgroundModes) ? infoPlist.UIBackgroundModes : []
    );
    backgroundModes.add('fetch');
    backgroundModes.add('processing');
    infoPlist.UIBackgroundModes = Array.from(backgroundModes);

    return configWithInfoPlist;
  });
};

export default withAppleHealth;
