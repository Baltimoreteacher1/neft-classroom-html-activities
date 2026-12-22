// The six 3D games as the rewards record knows them. No imports, so rewards.js can read this list cheaply.
export const rewardId = (id) => `3d${id}`;
export const ARCADE_GAME_IDS = ["glider", "builder", "hopper", "fusion", "island", "claim"].map(rewardId);
