export const missionPhrases = {
  start: ['Target coordinates confirmed!', 'Objective identified!', 'Coordinates locked. Moving out!', 'Mission accepted. Moving out!', 'Target acquired. Moving out!'],
  moving: ['On the move!', 'Proceeding to target!', 'Advancing to the objective!', 'Moving to coordinates!', 'Advancing on target!'],
  approaching: ['Closing in!', 'Target in sight!', 'Approaching the objective!', 'Final approach!'],
  arrival: ['Mission accomplished!', 'Objective reached!', 'Target secured!', 'Position secured. Mission complete!', 'Objective secured. Mission complete!'],
};

// Exhaust each stage's shuffled bag before refilling; avoid repeats across bags.
export function createMissionPhrasePicker(random = Math.random) {
  const bags = {}, last = {};
  return stage => {
    if (!missionPhrases[stage]) return null;
    if (!bags[stage]?.length) {
      const bag = bags[stage] = [...missionPhrases[stage]];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.at(-1) === last[stage]) [bag[0], bag[bag.length - 1]] = [bag.at(-1), bag[0]];
    }
    return last[stage] = bags[stage].pop();
  };
}
