// sessionFrames.js — a session and its frames in the database (db: ../db.js) go together. Frames are written only while their session is there, looked at
// in the same transaction, so whoever deletes it, this tab or another one, leaves none behind. An hour has 144,000 of them, and while the browser works on
// that many at once nothing else gets to the database, a recording that starts neither: here they are read and deleted in steps of about .1 s.

/** The frames of one session -> was it there? A database error throws; then none of them is written. */
export const addFrames = (db, sessionId, frames) => db.transaction("rw", db.sessions, db.frames, async () => {
  if (!(await db.sessions.get(sessionId))) return false;
  await db.frames.bulkAdd(frames);
  return true;
});

// Somebody waits for the database: a recording starts or is being saved, a session is opened in History. A removal goes on once nobody does, and there
// is one at a time: with seven sessions deleted a step of each stood before every Stop & save, which took 2 to 4 s.
let waited = 0, goOn = [], removing = Promise.resolve();
export async function databaseFirst(work) {
  waited++;
  try { return await work(); } finally { if (--waited === 0) for (const go of goOn.splice(0)) go(); }
}
const nobodyWaits = async () => { while (waited) await new Promise((r) => { goOn.push(r); }); };
const inTurn = (removal) => { const mine = removing.then(removal); removing = mine.catch(() => {}); return mine; };

const READ_STEP = 10000, DELETE_STEP = 500;

/** A session's frames in the order they were written. */
export async function readFrames(db, sessionId) {
  const own = () => db.frames.where("sessionId").equals(sessionId), frames = [];
  const [first] = await own().limit(1).primaryKeys(), [last] = await own().reverse().limit(1).primaryKeys();
  for (let id = first; id <= last; id += READ_STEP) {
    const some = await db.frames.where("id").between(id, id + READ_STEP, true, false).toArray();
    for (const f of some) if (f.sessionId === sessionId) frames.push(f); // another tab may have recorded at the same time
  }
  return frames;
}

// Each step looks for its frames in the transaction that deletes them, and there is a last one that finds none: only a look that may write clears the index of
// what the step before has deleted. Left in it, 100,000 deleted frames hold up every later look at their session for .3 to 3 s; cleared, for .05 s.
async function removeFrames(db, sessionId) {
  let found;
  do {
    await nobodyWaits();
    found = await db.transaction("rw", db.frames, async () => {
      const keys = await db.frames.where("sessionId").equals(sessionId).limit(DELETE_STEP).primaryKeys();
      await db.frames.bulkDelete(keys);
      return keys.length;
    });
  } while (found > 0);
}

/** gone(): the session is deleted. Its frames, which nobody can see or add to any more, follow; what a closed page leaves goes with the lost ones. */
export async function removeSession(db, id, gone = () => {}) {
  await db.sessions.delete(id);
  gone();
  await inTurn(() => removeFrames(db, id));
}

/** Every table in one transaction: all of them are emptied, or it throws and none is. */
export const emptyDatabase = (db) => db.transaction("rw", db.tables, () => Promise.all(db.tables.map((t) => t.clear())));

/**
 * Frames whose session is gone: until 2026-12-25 a recording in a second tab went on writing them after everything was deleted in the first.
 * Looked for by key, only between the sessions that are there and above them: reading through every frame took 14 s with 21 h of sessions. Between
 * them one number at a time: the browser goes over what was deleted there before (removeFrames), and ten such sessions in one look took seconds.
 * isRecording(id): that tab may still be at it; then they stay until a later visit. -> the sessions they belonged to
 */
export const removeLostFrames = (db, isRecording) => inTurn(async () => {
  const lost = [], look = async (above, below) => {
    await nobodyWaits();
    const id = await db.frames.where("sessionId").between(above, below, false, false).firstKey();
    if (id !== undefined && !isRecording(id) && !(await db.sessions.get(id))) lost.push(id); // a recording may have started since the keys were read
    return id;
  };
  let last = 0;
  for (const id of await db.sessions.toCollection().primaryKeys()) {
    while (++last < id) await look(last - 1, last + 1);
  }
  while (last !== undefined) last = await look(last, Infinity);
  for (const id of lost) await removeFrames(db, id);
  return lost;
});
