// Single authoritative list of optional world and story modules.
export const moduleList = [
  () => import('../world/NightSky.js'),
  () => import('../world/HouseWorld.js'),
  () => import('../characters/CharacterSystem.js')
];
