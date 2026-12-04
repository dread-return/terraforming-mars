export type Reward =
'1vp' |
'2vp' |
'3mc' |
'6mc' |
'any_resource' |
'card' |
'city' |
'delegate' |
'energy' |
'energy_production' |
'floater' |
'greenery' |
'heat' |
'heat_production' |
'moon_road' |
'moon_mine' |
'ocean' |
'plant' |
'plant_production' |
'resource' |
'steel' |
'steel_production' |
'titanium' |
'titanium_production' |
'tr' |
'venus_scale';

/**
 * Rewards that can be drawn on a planetary track row. Besides Pathfinders' own, the Mercury track (Mercury vs Mars),
 * which works the same way and is drawn with them, has assets, Act cards and standard resources. Those are granted
 * by the Mercury code, not by PathfindersExpansion.
 */
export type TrackReward = Reward | 'asset' | 'act' | 'standard_resource';
