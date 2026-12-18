const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');

const schemaUtils = require('./lib/schemaUtils.js');
const gameRegistry = require('./games/index.js');

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const VALID_ROLES = ['admin', 'p1', 'p2', 'overlay'];

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);

app.use(express.static(path.join(__dirname, 'public')));
app.use('/games', express.static(path.join(__dirname, 'games')));
app.use('/lib', express.static(path.join(__dirname, 'lib')));

app.get('/overlay', (req, res) => res.sendFile(path.join(__dirname, 'public', 'overlay.html')));
// Redirect (not sendFile) so the browser's URL matches the file's real static path —
// overlay2.html's relative asset references (overlay2.css, ../affiliations.js, etc.)
// only resolve correctly when loaded from that path.
app.get('/overlay2', (req, res) => res.redirect('/games/marvel-crisis-protocol/overlay/overlay2.html'));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/player1', (req, res) => res.sendFile(path.join(__dirname, 'public', 'player.html')));
app.get('/player2', (req, res) => res.sendFile(path.join(__dirname, 'public', 'player.html')));

app.get('/api/games', (req, res) => res.json(gameRegistry.listGames()));

// --- state load/persist ---

function loadState() {
  if (fs.existsSync(STATE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      if (parsed && parsed.activeGame && gameRegistry.getGame(parsed.activeGame) && parsed.data) {
        return parsed;
      }
    } catch (err) {
      console.error('Failed to read data/state.json, falling back to defaults:', err.message);
    }
  }
  const defaultGame = gameRegistry.getDefaultGame();
  return {
    activeGame: defaultGame.id,
    data: schemaUtils.buildDefaultState(defaultGame),
  };
}

function persistState() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2), (err) => {
    if (err) console.error('Failed to persist state:', err.message);
  });
}

let state = loadState();

function currentSchema() {
  return gameRegistry.getGame(state.activeGame);
}

function syncPayload() {
  const schema = currentSchema();
  return {
    activeGame: schema.id,
    label: schema.label,
    schema: { sharedFields: schema.sharedFields, playerFields: schema.playerFields },
    data: state.data,
  };
}

// --- socket handling ---

// Looks up + permission-checks a single { path, value } change against the active schema.
// Returns { path, def, value } (value not yet validated) or throws with a message.
function checkChange(role, fieldPath, value) {
  const schema = currentSchema();
  const fieldDef = typeof fieldPath === 'string' ? schemaUtils.getFieldDef(schema, fieldPath) : null;

  if (!fieldDef) {
    throw new Error(`Unknown field path: ${fieldPath}`);
  }

  // Players may write playerEditable fields in their own slot or in the shared (match) fields,
  // so tables without an admin can still update things like the round.
  const allowed =
    role === 'admin' ||
    ((role === 'p1' || role === 'p2') &&
      (schemaUtils.isOwnSlotPath(fieldPath, role) || fieldPath.indexOf('shared.') === 0) &&
      fieldDef.playerEditable === true);

  if (!allowed) {
    throw new Error(`Not permitted to edit: ${fieldPath}`);
  }

  return { path: fieldPath, def: fieldDef, value };
}

// How many dependsOn hops a field is from an independent field (0 = independent).
function dependencyDepth(schema, fieldPath) {
  let depth = 0;
  let def = schemaUtils.getFieldDef(schema, fieldPath);
  while (def && def.dependsOn && depth < 10) {
    fieldPath = schemaUtils.dependencyPath(fieldPath, def);
    def = schemaUtils.getFieldDef(schema, fieldPath);
    depth++;
  }
  return depth;
}

// Applies a set of changes atomically. Every change is permission-checked and validated
// against a staged copy of the state, parents before dependents, so a dependent enum (e.g.
// a captain) is checked against the parent value (e.g. guild) *as it will be after this
// batch*. Dependent fields left holding a value their parent no longer allows are reset to
// '' ("cascade"). Throws on any failure and leaves live state untouched.
function applyChanges(role, changes) {
  const schema = currentSchema();
  const checked = changes.map((c) => checkChange(role, c && c.path, c && c.value));
  checked.sort((a, b) => dependencyDepth(schema, a.path) - dependencyDepth(schema, b.path));

  const staged = JSON.parse(JSON.stringify(state.data));
  checked.forEach(({ path: fieldPath, def, value }) => {
    const depPath = schemaUtils.dependencyPath(fieldPath, def);
    const parentValue = depPath ? schemaUtils.getAtPath(staged, depPath) : undefined;
    schemaUtils.setAtPath(staged, fieldPath, schemaUtils.validateValue(def, value, parentValue));
  });

  const all = schemaUtils
    .listFieldPaths(schema.sharedFields, 'shared')
    .concat(schemaUtils.listFieldPaths(schema.playerFields, 'players.p1'))
    .concat(schemaUtils.listFieldPaths(schema.playerFields, 'players.p2'))
    .filter(({ def }) => def.dependsOn)
    .sort((a, b) => dependencyDepth(schema, a.path) - dependencyDepth(schema, b.path));
  all.forEach(({ path: fieldPath, def }) => {
    const parentValue = schemaUtils.getAtPath(staged, schemaUtils.dependencyPath(fieldPath, def));
    if (schemaUtils.allowedValues(def, parentValue).indexOf(schemaUtils.getAtPath(staged, fieldPath)) === -1) {
      schemaUtils.setAtPath(staged, fieldPath, '');
    }
  });

  state.data = staged;
}

io.on('connection', (socket) => {
  const role = socket.handshake.query.role;
  if (VALID_ROLES.indexOf(role) === -1) {
    socket.disconnect(true);
    return;
  }
  socket.data.role = role;

  socket.emit('state:sync', syncPayload());

  socket.on('game:select', ({ gameId } = {}) => {
    if (socket.data.role !== 'admin') {
      socket.emit('state:error', { message: 'Only admin can switch games' });
      return;
    }
    const game = gameRegistry.getGame(gameId);
    if (!game) {
      socket.emit('state:error', { message: `Unknown game id: ${gameId}` });
      return;
    }
    state = {
      activeGame: game.id,
      data: schemaUtils.buildDefaultState(game),
    };
    persistState();
    io.emit('state:sync', syncPayload());
  });

  socket.on('state:update', ({ path: fieldPath, value } = {}) => {
    try {
      applyChanges(socket.data.role, [{ path: fieldPath, value }]);
    } catch (err) {
      socket.emit('state:error', { message: err.message });
      return;
    }
    persistState();
    io.emit('state:sync', syncPayload());
  });

  // Applies a batch of changes as a single atomic write: either every change is valid and
  // permitted and they're all applied together with one broadcast, or none are applied.
  // This is what lets the admin/player pages stage several edits and push them to the
  // overlay in one clean update instead of the overlay flickering through each field
  // as it's edited.
  socket.on('state:updateBatch', ({ changes } = {}, ack) => {
    const respond = typeof ack === 'function' ? ack : () => {};

    if (!Array.isArray(changes) || changes.length === 0) {
      respond({ ok: false, message: 'No changes provided' });
      return;
    }

    try {
      applyChanges(socket.data.role, changes);
    } catch (err) {
      respond({ ok: false, message: err.message });
      return;
    }
    persistState();
    io.emit('state:sync', syncPayload());
    respond({ ok: true });
  });
});

function lanAddress() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) return iface.address;
    }
  }
  return null;
}

httpServer.listen(PORT, '0.0.0.0', () => {
  const lan = lanAddress();
  console.log(`Tabletop scoreboard server listening on port ${PORT}`);
  console.log('');
  console.log('  On this machine:');
  console.log(`    Admin panel:   http://localhost:${PORT}/admin`);
  console.log(`    Overlay (OBS): http://localhost:${PORT}/overlay`);
  console.log(`    Player 1/2:    http://localhost:${PORT}/player1  http://localhost:${PORT}/player2`);
  if (lan) {
    console.log('');
    console.log('  From other devices on this network:');
    console.log(`    Admin panel:   http://${lan}:${PORT}/admin`);
    console.log(`    Overlay (OBS): http://${lan}:${PORT}/overlay`);
    console.log(`    Player 1/2:    http://${lan}:${PORT}/player1  http://${lan}:${PORT}/player2`);
  }
});
