export const CONFIG = {
  // Track & lanes
  LANE_X: [-2.6, 0, 2.6],
  ROAD_WIDTH: 9.2,
  LEVEL_LENGTH: 1320, // meters to the Vending Machine Station
  TIME_LIMIT: 72.0, // seconds on the countdown clock

  // Speeds (meters/second)
  BASE_SPEED: 25.0,
  MAX_SPEED: 34.5,
  DASH_SPEED_MULT: 1.52,
  TRASH_SPEED_MULT: 0.92,

  // Player physics
  LANE_SWITCH_SPEED: 16.5,
  GRAVITY: 46.0,
  JUMP_VELOCITY: 15.8,
  DOUBLE_JUMP_VELOCITY: 14.2,
  FAST_FALL_VELOCITY: -28.0,
  SLIDE_DURATION: 0.68,
  PLAYER_STAND_HEIGHT: 1.9,
  PLAYER_SLIDE_HEIGHT: 0.82,
  PLAYER_HALF_WIDTH: 0.44,

  // Super Dash
  DASH_START_ENERGY: 45,
  DASH_MIN_ENERGY: 35,
  DASH_DURATION: 2.15,
  DASH_ENERGY_COST: 45,
  DASH_PASSIVE_REGEN: 2.2, // per second
  DASH_CAN_ENERGY: 2.0,
  DASH_CLOSE_CALL_ENERGY: 24,

  // Mechanics
  CANS_FOR_SHIELD: 100,
  SHIELD_DURATION: 10.0,
  TRASH_HEAD_DURATION: 4.0,
  CLOSE_CALL_LATERAL_MARGIN: 1.18,
  CLOSE_CALL_VERTICAL_MARGIN: 0.78,
  CLOSE_CALL_COOLDOWN: 0.28,
  MULTIPLIER_MAX: 8,
  MULTIPLIER_DECAY_TIME: 6.5,

  // Scoring
  SCORE_DISTANCE_RATE: 12,
  SCORE_CAN: 25,
  SCORE_CLOSE_CALL: 250,
  SCORE_SMASH: 350,
  SCORE_TRASH_PUNT: 200,
  SCORE_TIME_BONUS_PER_SEC: 180,

  // Palette (clean PS1 arcade retro-cyberpunk daylight-sunset contrast)
  COLORS: {
    skyTop: 0x091632,
    skyMid: 0x163868,
    skyHorizon: 0xff6e5a,
    fog: 0x182b52,
    road: 0x151e30,
    roadShoulder: 0x20304d,
    laneStripe: 0x35e6ff,
    curbAmber: 0xffb020,
    chrome: 0xe6f0ff,
    cobalt: 0x1b6eff,
    vermilion: 0xff364c,
    cyan: 0x24e5ff,
    amber: 0xffa61a,
    lime: 0xb8ff2c,
  },
};
