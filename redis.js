const Redis = require('ioredis');

const client = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

client.on('error', (err) => console.error('Redis error:', err.message));

// Keeps only the best (lowest) score per identityKey in a ZSET, with a companion
// JSON meta hash updated atomically alongside it.
client.defineCommand('zaddIfBetter', {
  numberOfKeys: 2,
  lua: `
    local current = redis.call('ZSCORE', KEYS[1], ARGV[1])
    if (not current) or (tonumber(current) > tonumber(ARGV[2])) then
      redis.call('ZADD', KEYS[1], ARGV[2], ARGV[1])
      redis.call('HSET', KEYS[2], ARGV[1], ARGV[3])
      return 1
    end
    return 0
  `
});

const SESSION_TTL = 60 * 60; // 1 hour, matches previous in-memory sweep window

function sessionKey(sessionId) {
  return `claudus:session:${sessionId}`;
}

function soloKey(sessionId) {
  return `claudus:solo:${sessionId}`;
}

async function getSession(sessionId) {
  const raw = await client.get(sessionKey(sessionId));
  return raw ? JSON.parse(raw) : null;
}

async function setSession(sessionId, session, ttlSeconds = SESSION_TTL) {
  await client.set(sessionKey(sessionId), JSON.stringify(session), 'EX', ttlSeconds);
}

async function touchSession(sessionId, ttlSeconds = SESSION_TTL) {
  await client.expire(sessionKey(sessionId), ttlSeconds);
}

async function deleteSession(sessionId) {
  await client.del(sessionKey(sessionId));
}

async function getSoloSession(sessionId) {
  const raw = await client.get(soloKey(sessionId));
  return raw ? JSON.parse(raw) : null;
}

async function setSoloSession(sessionId, soloSession, ttlSeconds = SESSION_TTL) {
  await client.set(soloKey(sessionId), JSON.stringify(soloSession), 'EX', ttlSeconds);
}

async function deleteSoloSession(sessionId) {
  await client.del(soloKey(sessionId));
}

// ---- Daily run tracking (in-progress attempt at the word of the day) ----

const DAILY_RUN_TTL = 60 * 60 * 2; // 2 hours

function dailyRunKey(runId) {
  return `claudus:dailyrun:${runId}`;
}

async function getDailyRun(runId) {
  const raw = await client.get(dailyRunKey(runId));
  return raw ? JSON.parse(raw) : null;
}

async function setDailyRun(runId, run, ttlSeconds = DAILY_RUN_TTL) {
  await client.set(dailyRunKey(runId), JSON.stringify(run), 'EX', ttlSeconds);
}

async function deleteDailyRun(runId) {
  await client.del(dailyRunKey(runId));
}

// ---- Daily (word-of-the-day) leaderboard ----

const DAILY_TTL = 60 * 60 * 48; // 48h buffer past the calendar day

function dailyLeaderboardKey(date) {
  return `claudus:daily:leaderboard:${date}`;
}

function dailyMetaKey(date) {
  return `claudus:daily:meta:${date}`;
}

// Composite score: fewer attempts wins, ties broken by faster time.
// Failed runs are recorded with attempts=999 so they always sort after solves.
function dailyCompositeScore(attempts, completionTimeMs) {
  return attempts * 10_000_000 + completionTimeMs;
}

async function submitDailyResult({ identityKey, pseudo, date, found, attempts, completionTimeMs }) {
  const effectiveAttempts = found ? attempts : 999;
  const score = dailyCompositeScore(effectiveAttempts, completionTimeMs);
  const meta = JSON.stringify({ pseudo, found, attempts, completionTimeMs });

  await client.zaddIfBetter(dailyLeaderboardKey(date), dailyMetaKey(date), identityKey, score, meta);
  await client.expire(dailyLeaderboardKey(date), DAILY_TTL);
  await client.expire(dailyMetaKey(date), DAILY_TTL);
}

async function getDailyLeaderboard(date, limit = 50) {
  const identityKeys = await client.zrange(dailyLeaderboardKey(date), 0, limit - 1);
  if (identityKeys.length === 0) return [];

  const metaValues = await client.hmget(dailyMetaKey(date), ...identityKeys);

  return identityKeys.map((key, index) => {
    const meta = metaValues[index] ? JSON.parse(metaValues[index]) : {};
    return {
      rank: index + 1,
      pseudo: meta.pseudo || '???',
      found: !!meta.found,
      attempts: meta.attempts || 0,
      completionTimeMs: meta.completionTimeMs || null
    };
  });
}

// ---- All-time multiplayer leaderboard ----

const ALLTIME_KEY = 'claudus:leaderboard:alltime';
const ALLTIME_PSEUDO_KEY = 'claudus:leaderboard:alltime:pseudo';
const ALLTIME_GAMES_KEY = 'claudus:leaderboard:alltime:games';

async function submitMultiplayerResult({ identityKey, pseudo, scoreDelta }) {
  await client.zincrby(ALLTIME_KEY, scoreDelta, identityKey);
  await client.hset(ALLTIME_PSEUDO_KEY, identityKey, pseudo);
  await client.hincrby(ALLTIME_GAMES_KEY, identityKey, 1);
}

async function getAlltimeLeaderboard(limit = 50) {
  const raw = await client.zrevrange(ALLTIME_KEY, 0, limit - 1, 'WITHSCORES');
  if (raw.length === 0) return [];

  const identityKeys = [];
  const scores = [];
  for (let i = 0; i < raw.length; i += 2) {
    identityKeys.push(raw[i]);
    scores.push(Number(raw[i + 1]));
  }

  const pseudos = await client.hmget(ALLTIME_PSEUDO_KEY, ...identityKeys);
  const gamesPlayed = await client.hmget(ALLTIME_GAMES_KEY, ...identityKeys);

  return identityKeys.map((key, index) => ({
    rank: index + 1,
    pseudo: pseudos[index] || '???',
    totalScore: scores[index],
    gamesPlayed: Number(gamesPlayed[index]) || 0
  }));
}

module.exports = {
  client,
  getSession,
  setSession,
  touchSession,
  deleteSession,
  getSoloSession,
  setSoloSession,
  deleteSoloSession,
  getDailyRun,
  setDailyRun,
  deleteDailyRun,
  submitDailyResult,
  getDailyLeaderboard,
  submitMultiplayerResult,
  getAlltimeLeaderboard
};
