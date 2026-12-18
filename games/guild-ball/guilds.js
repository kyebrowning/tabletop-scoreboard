// Guild Ball guilds and their rosters.
//
// One entry per guild. schema.js derives the guild dropdown and every roster dropdown
// (captain / mascot / players) from this file, so adding a guild or a model here is all
// that's needed. The overlay loads the same file to look up each guild's icon.
//
//   name      Guild name; this exact string is stored in the match state.
//   icon      File name (no extension) in games/guild-ball/assets/guild_icons/<icon>.svg
//   color     Hex color of the guild (from the GBPlaybook stylesheet). The overlay uses it as
//             the background of the player's name/score/guild header.
//   captains  Models selectable in the Captain slot.
//   mascots   Models selectable in the Mascot slot.
//   players   Models selectable in the remaining player slots (Union models can simply be
//             listed under every guild that can take them).
//
// The entries below are PLACEHOLDERS - replace the model names and icons with real data.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.guildBallGuilds = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  return [
    {
      name: 'Alchemists',
      icon: 'alchemists',
      color: '#4e9339',
      captains: ['Midas', 'Smoke', 'Soma'],
      mascots: ['Flask', 'Naja'],
      players: ['Calculus', 'vCalculus', 'Crucible', 'Kami', 'Katalyst', 'vKatalyst', 'Mercury', 'Venin', 'Vitriol', 'Compound', 'Heat', 'Phosphor']
    },
    {
      name: 'Blacksmiths',
      icon: 'blacksmiths',
      color: '#82969f',
      captains: ['Anvil', 'Burnish', 'Culverin', 'Farris', 'Furnace', 'Hearth'],
      mascots: [],
      players: ['Alloy', 'Bolt', 'Cast', 'Cinder', 'vCinder', 'Cutlass', 'Iron', 'Sledge']
    },
    {
      name: 'Brewers',
      icon: 'brewers',
      color: '#cdb320',
      captains: ['Tapper', 'Esters', 'Corker'],
      mascots: ['Scum', 'Quaff'],
      players: ['vDecimate', 'Flea', 'Friday', 'Hooper', 'Mash', 'Pintpot', 'Spigot', 'vSpigot', 'Stave', 'Stoker', 'Lucky']
    },
    {
      name: 'Butchers',
      icon: 'butchers',
      color: '#ce1f27',
      captains: ['Ox', 'Fillet', 'vBoar'],
      mascots: ['Truffles', 'Princess'],
      players: ['Boar', 'Boiler', 'Brisket', 'vBrisket', 'vGutter', 'Layne', 'Meathook', 'vOx', 'Shank', 'Tenderiser', 'Cinnamon', 'Roast'],
    },
    {
      name: 'Cooks',
      icon: 'cooks',
      color: '#eb2629',
      captains: ['Wellington'],
      mascots: ['Pepper'],
      players: ['Cinnamon', 'Roast', 'Spice', 'Sugar', 'Shank', 'Tenderiser']
    },
    {
      name: 'Engineers',
      icon: 'engineers',
      color: '#76151e',
      captains: ['Ballista', 'Pin Vice', 'Rivet'],
      mascots: ['Mainspring', 'Mother'],
      players: ['Colossus', 'vHarriet', 'Hoist', 'Locus', 'Nomad', 'Ratchet', 'Salvo', 'Velocity', 'vVelocity', 'Compound', 'Fuse', 'Spade']
    },
    {
      name: 'Falconers',
      icon: 'falconers',
      color: '#39653b',
      captains: ['Devana'],
      mascots: ['Felsi'],
      players: ['Ikaros', 'Mataagi', 'Minerva', 'Rundaas', 'Egret', 'vHearne']
    },
    {
      name: 'Farmers',
      icon: 'farmers',
      color: '#ea8329',
      captains: ['Thresher', 'Grange', 'Festival'],
      mascots: ['Peck', 'Buckwheat'],
      players: ['Amber', 'Bushel', 'Fallow', 'Harrow', 'vHonour', 'Jackstraw', 'Millstone', 'Ploughman', 'Tater', 'Windle', 'Lamb', 'Shearer']
    },
    {
      name: 'Fishermen', 
      icon: 'fishermen',
      color: '#50b8c8',
      captains: ['Shark', 'Corsair', 'Yukai'],
      mascots: ['Salt', 'Tentacles'],
      players: ['Angel', 'Greyscales', 'Hag', 'Jac', 'Knuckles', 'Kraken', 'Sakana', 'vSakana', 'Siren', 'vSiren', 'Fathom', 'Horizon']
    },
    {
      name: 'Hunters', 
      icon: 'hunters',
      color: '#39653b',
      captains: ['Theron', 'Skatha', 'Steeljaw'],
      mascots: ['Fahad', 'Snow'],
      players: ['Chaska', 'Edge', 'Egret', 'Herne', 'vHearne', 'Jaecar', 'vMinx', 'Seenah', 'Ulfr', 'Zarola', 'Mataagi', 'Minerava']
    },
    {
      name: 'Lamplighters',
      icon: 'lamplighters',
      color: '#00994a',
      captains: ['Nightlight'],
      mascots: ['Soot'],
      players: ['Beacon', 'Wick', 'Heat', 'Phosphor', 'Crucible', 'Mercury']
    },
    {
      name: 'Lumberjacks',
      icon: 'lumberjacks',
      color: '#416abb',
      captains: ['Oak'],
      mascots: ['Chipper'],
      players: ['Bucker', 'Cross/Cut', 'Itsa', 'Tinder', 'Flint', 'Mallet']
    },
    {
      name: 'Masons',
      icon: 'masons',
      color: '#416abb',
      captains: ['Honour', 'Hammer', 'Corbelli'],
      mascots: ['Marbles', 'Wrecker'],
      players: ['Brick', 'Champ', 'Chisel', 'vChisel', 'Flint', 'Granite', 'Harmony', 'vHarmony', 'Mallet', 'Tower', 'Lucky', 'Bucker', 'Tinder'],
    },
    {
      name: 'Miners',
      icon: 'miners',
      color: '#76151e',
      captains: ['Shaft'],
      mascots: ['Digger'],
      players: ['Fissure', 'Fuse', 'Mule', 'Spade', 'Colossus', 'Salvo']
    },
    {
      name: 'Morticians',
      icon: 'morticians',
      color: '#1d2022',
      captains: ['Obulus', 'Scalpel', 'Mourn'],
      mascots: ['Dirge', 'Vileswarm'],
      players: ['Bonesaw', 'Brainpan/Memory', 'Casket', 'Cosset', 'Gaffer', 'Ghast', 'Graves', 'vGraves', 'vHemlocke', 'Silence', 'Pelage', 'Skulk']
    },
    {
      name: 'Navigators',
      icon: 'navigators',
      color: '#50b8c8',
      captains: ['Windfinder'],
      mascots: ['Wander'],
      players: ['Azimuth', 'Ebb', 'Fathom', 'Horizon', 'Angel', 'Siren']
    },
    {
      name: 'Order',
      icon: 'order',
      color: '#5b257f',
      captains: ['sBrisket'],
      mascots: ['Pride'],
      players: ['Benediction', 'vFangtooth', 'Grace', 'Harry', 'Mist', 'sSpigot']
    },
    {
      name: 'Ratcatchers',
      icon: 'ratcatchers',
      color: '#1d2022',
      captains: ['Piper'],
      mascots: ['Squeak'],
      players: ['Miasma', 'Pelage', 'Scourge', 'Skulk', 'Bonesaw', 'vGraves']
    },
    {
      name: 'Shepherds',
      icon: 'shepherds',
      color: '#de7523',
      captains: ['Herder'],
      mascots: ['Babe'],
      players: ['Crook/Hook', 'Lamb', 'Ram', 'Shearer', 'Bushel', 'vHonour']
    },
    {
      name: 'Union',
      icon: 'union',
      color: '#5b257f',
      captains: ['Blackheart', 'vRage', 'vGreede'],
      mascots: ['Coin', 'Stongbox'],
      players: ['Avarisse/Greede', 'Decimate', 'Fangtooth', 'Gutter', 'Hemlocke', 'Minx', 'Rage', 'Snakeskin', 'Benediction', 'Grace', 'Harry', 'Mist']
    }
  ];
}));
