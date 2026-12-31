// Only reviewed, real audio files belong here. An empty map means preparation
// is pending; the current voice path stays available until the clips exist.
export const missionRecordings = {};

export function getMissionRecording(text, language = 'en') {
  return language === 'en' ? missionRecordings[text] || null : null;
}
