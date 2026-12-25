// Every spoken line carries one mood. The mood picks the pose, and the voice layer uses
// the same mood, so the face and the voice can't disagree.
export const MOODS = {
  neutral: 'neutral', explain: 'explain', curious: 'think', confused: 'think', happy: 'delight',
  angry: 'angry', warning: 'stern', sad: 'sad', fear: 'afraid', whisper: 'lean', sly: 'lean',
};
export const poseFor = (mood) => MOODS[mood] || 'explain';
