// Guild Ball tournament match schema.
// Sent to clients as plain JSON (via Socket.IO).
//
// Each player picks a guild, then a captain, mascot and other team members from that
// guild's roster. The roster fields are dependent enums (dependsOn / valuesByParent), so
// their choices follow whichever guild is selected. All the data lives in guilds.js.

const guilds = require('./guilds.js');
const guildValues = [''].concat(guilds.map((g) => g.name));

// { guildName: ['', ...models] } for one of the guilds.js lists (captains / mascots / players).
function rosterBy(listKey) {
  const map = {};
  guilds.forEach((g) => {
    map[g.name] = [''].concat(g[listKey] || []);
  });
  return map;
}

function rosterSlot(label, listKey) {
  return {
    type: 'enum',
    label,
    dependsOn: 'guild',
    valuesByParent: rosterBy(listKey),
    typeahead: true,
    playerEditable: true,
    default: '',
  };
}

// Guilds with no mascot (empty `mascots` in guilds.js, e.g. Blacksmiths) get a fifth
// player in its place. Every other guild only gets the blank choice for this slot.
function noMascotExtraBy() {
  const map = {};
  guilds.forEach((g) => {
    map[g.name] = (g.mascots || []).length === 0 ? [''].concat(g.players || []) : [''];
  });
  return map;
}

const playerFields = {
  name: { type: 'string', label: 'Player Name', playerEditable: true, default: '' },
  guild: { type: 'enum', label: 'Guild', values: guildValues, playerEditable: true, default: '' },
  roster: {
    captain: rosterSlot('Captain', 'captains'),
    mascot: rosterSlot('Mascot', 'mascots'),
    player1: rosterSlot('Player 1', 'players'),
    player2: rosterSlot('Player 2', 'players'),
    player3: rosterSlot('Player 3', 'players'),
    player4: rosterSlot('Player 4', 'players'),
    player5: {
      type: 'enum',
      label: 'Player 5',
      placeholder: '(for blacksmith players only)', // shown in place of "— Select —"
      dependsOn: 'guild',
      valuesByParent: noMascotExtraBy(),
      typeahead: true,
      playerEditable: true,
      default: '',
    },
  },
  vp: { type: 'number', label: 'Victory Points', playerEditable: true, default: 0 },
};

module.exports = {
  id: 'guild-ball',
  label: 'Guild Ball',
  sharedFields: {}, // This will break the build if this doesn't get passed. So passing an empty object as players share no fields
  playerFields,
};
