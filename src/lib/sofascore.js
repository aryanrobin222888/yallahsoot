import axios from "axios";
import connectDB from "./db";
import SofaCache from "@/models/SofaCache";
import mongoose from "mongoose";

const LEAGUE_MAPPING = {
  "16": { apiFootballId: 1, season: 2026 },    // World Cup 2026
  "7": { apiFootballId: 2, season: 2025 },     // Champions League
  "17": { apiFootballId: 39, season: 2025 },   // Premier League
  "8": { apiFootballId: 140, season: 2025 },   // La Liga
  "35": { apiFootballId: 78, season: 2025 },   // Bundesliga
  "23": { apiFootballId: 135, season: 2025 },  // Serie A
  "34": { apiFootballId: 61, season: 2025 },   // Ligue 1
  "955": { apiFootballId: 307, season: 2025 }, // Saudi Pro League
  "808": { apiFootballId: 233, season: 2025 }, // Egypt Premier League
  "679": { apiFootballId: 3, season: 2025 },    // Europa League
  "200": { apiFootballId: 239, season: 2025 }, // Morocco Botola Pro
};

const REVERSE_LEAGUE_MAPPING = {
  1: "16",     // World Cup 2026
  2: "7",      // Champions League
  39: "17",    // Premier League
  140: "8",    // La Liga
  78: "35",    // Bundesliga
  135: "23",   // Serie A
  61: "34",    // Ligue 1
  307: "955",  // Saudi Pro League
  233: "808",  // Egypt Premier League
  3: "679",    // Europa League
  239: "200",  // Morocco Botola Pro
};

function mapPosition(apiPos) {
  if (!apiPos) return "Forward";
  const p = apiPos.toLowerCase();
  if (p.includes("goalkeeper")) return "Goalkeeper";
  if (p.includes("defender")) return "Defender";
  if (p.includes("midfielder")) return "Midfielder";
  if (p.includes("attacker") || p.includes("forward")) return "Forward";
  return "Forward";
}

function mapApiFootballSquadToSofa(apiResponse) {
  const players = apiResponse?.response?.[0]?.players || [];
  const mapped = players.map(p => {
    return {
      player: {
        id: p.id,
        name: p.name,
        dateOfBirthTimestamp: p.age ? Math.floor((Date.now() - (p.age) * 365.25 * 24 * 3600 * 1000) / 1000) : null,
        height: null,
        country: {
          name: null,
          alpha2: null
        }
      },
      shirtNumber: p.number || null,
      position: mapPosition(p.position)
    };
  });
  return { players: mapped };
}

async function mapApiFootballLeaguesToSofa(apiResponse, db) {
  const list = apiResponse?.response || [];
  const uniqueTournaments = [];
  const addedIds = new Set();
  
  for (const entry of list) {
    const apiLeagueId = entry.league.id;
    const sofaId = REVERSE_LEAGUE_MAPPING[apiLeagueId];
    if (sofaId && !addedIds.has(sofaId)) {
      addedIds.add(sofaId);
      const arabicName = await getArabicNameFromDb(entry.league.name, db);
      uniqueTournaments.push({
        id: Number(sofaId),
        name: entry.league.name,
        slug: entry.league.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        fieldTranslations: {
          nameTranslation: { ar: arabicName }
        },
        category: {
          name: entry.country.name,
          slug: entry.country.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          alpha2: getCountryAlpha2(entry.country.name)
        }
      });
    }
  }
  
  return { uniqueTournaments };
}

function sumCards(cardMinutes) {
  if (!cardMinutes) return 0;
  return Object.values(cardMinutes).reduce((acc, current) => {
    if (current && current.total) {
      return acc + current.total;
    }
    return acc;
  }, 0);
}

function mapApiFootballTeamStatsToSofa(apiResponse) {
  const resp = apiResponse?.response;
  if (!resp) {
    return { statistics: {} };
  }
  
  const fixtures = resp.fixtures || {};
  const goals = resp.goals || {};
  const cleanSheets = resp.clean_sheet || {};
  const cards = resp.cards || {};
  
  return {
    statistics: {
      matches: fixtures.played?.total || 0,
      goalsScored: goals.for?.total?.total || 0,
      goalsConceded: goals.against?.total?.total || 0,
      cleanSheets: cleanSheets.total || 0,
      yellowCards: sumCards(cards.yellow),
      redCards: sumCards(cards.red),
      wins: fixtures.wins?.total || 0,
      losses: fixtures.loses?.total || 0,
      draws: fixtures.draws?.total || 0
    }
  };
}

async function getArabicNameFromDb(englishName, db) {
  if (!englishName) return englishName;
  try {
    const key = englishName.trim().toLowerCase();
    const doc = await db.collection("translations").findOne({ englishKey: key });
    if (doc?.arabicValue) {
      return doc.arabicValue;
    }
  } catch (e) {
    console.error("[Translation Lookup Error]:", e.message);
  }
  return englishName;
}

function getCountryAlpha2(country) {
  if (!country) return null;
  const map = {
    "England": "gb",
    "Spain": "es",
    "Italy": "it",
    "Germany": "de",
    "France": "fr",
    "Saudi Arabia": "sa",
    "Egypt": "eg",
    "Morocco": "ma",
    "Brazil": "br",
    "Argentina": "ar",
    "South Korea": "kr",
    "South Africa": "za",
    "Czech Republic": "cz",
    "Canada": "ca",
    "USA": "us",
    "Switzerland": "ch",
    "Uruguay": "uy",
    "Belgium": "be",
    "Portugal": "pt",
    "Wales": "gb-wls",
    "Scotland": "gb-sct",
    "Northern Ireland": "gb-nir",
    "Netherlands": "nl",
    "Croatia": "hr",
    "Japan": "jp",
    "Senegal": "sn",
    "Algeria": "dz",
    "Tunisia": "tn",
    "Sweden": "se",
    "Turkey": "tr",
    "Denmark": "dk",
    "Mexico": "mx",
    "Colombia": "co",
    "Chile": "cl",
    "Ecuador": "ec",
    "Peru": "pe",
    "Venezuela": "ve",
    "Paraguay": "py",
    "Bolivia": "bo",
    "Honduras": "hn",
    "Costa Rica": "cr",
    "Panama": "pa",
    "Jamaica": "jm",
    "Cameroon": "cm",
    "Nigeria": "ng",
    "Ivory Coast": "ci",
    "Ghana": "gh",
    "Mali": "ml",
    "Guinea": "gn",
    "Iraq": "iq",
    "Iran": "ir",
    "Qatar": "qa",
    "UAE": "ae",
    "Australia": "au",
    "New Zealand": "nz",
  };
  return map[country] || map[country.trim()] || null;
}

function mapApiFootballTeamToSofa(apiResponse) {
  const teamData = apiResponse?.response?.[0]?.team;
  if (!teamData) {
    return { team: null };
  }
  
  return {
    team: {
      id: teamData.id,
      name: teamData.name,
      shortName: teamData.name,
      slug: teamData.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      country: {
        name: teamData.country,
        alpha2: getCountryAlpha2(teamData.country)
      }
    }
  };
}

function mapApiFootballStandingsToSofa(apiResponse) {
  const response = apiResponse?.response?.[0];
  if (!response?.league?.standings) {
    return { standings: [] };
  }

  const sofascoreStandings = response.league.standings.map((groupStandings, groupIdx) => {
    const groupName = groupStandings[0]?.group || `Group ${groupIdx + 1}`;
    
    const rows = groupStandings.map((row) => {
      let promotionText = "";
      const desc = (row.description || "").toLowerCase();
      if (desc.includes("champions league")) {
        promotionText = "Champions League";
      } else if (desc.includes("europa league")) {
        promotionText = "Europa League";
      } else if (desc.includes("conference league")) {
        promotionText = "Conference League";
      } else if (desc.includes("relegation")) {
        promotionText = "Relegation";
      }

      return {
        position: row.rank,
        team: {
          id: row.team.id,
          name: row.team.name,
          shortName: row.team.name,
          slug: row.team.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        },
        matches: row.all?.played || 0,
        wins: row.all?.win || 0,
        draws: row.all?.draw || 0,
        losses: row.all?.lose || 0,
        scoresFor: row.all?.goals?.for || 0,
        scoresAgainst: row.all?.goals?.against || 0,
        scoreDiffFormatted: row.goalsDiff > 0 ? `+${row.goalsDiff}` : String(row.goalsDiff),
        points: row.points || 0,
        form: (row.form || "").split("").join(","),
        promotion: promotionText ? { text: promotionText } : null
      };
    });

    return {
      name: groupName,
      rows: rows
    };
  });

  return { standings: sofascoreStandings };
}

function mapApiFootballScorersToSofa(apiResponse) {
  const list = apiResponse?.response || [];
  const results = list.map((entry) => {
    const p = entry.player;
    const stats = entry.statistics?.[0] || {};
    const team = stats.team || {};
    
    return {
      player: {
        id: p.id,
        name: p.name,
        shortName: p.name,
        slug: p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      },
      team: {
        id: team.id,
        name: team.name,
        shortName: team.name,
        slug: team.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      },
      goals: stats.goals?.total || 0,
      assists: stats.goals?.assists || 0
    };
  });
  
  return { results };
}

function getMockCupTrees() {
  return {
    cupTrees: [
      {
        rounds: [
          {
            description: "Round of 32",
            type: 32,
            blocks: [
              {
                blockId: "wc_73",
                seriesStartDateTimestamp: 1782756000,
                finished: false,
                participants: [
                  { team: { id: 900730, name: "1C" } },
                  { team: { id: 900731, name: "2F" } }
                ]
              },
              {
                blockId: "wc_74",
                seriesStartDateTimestamp: 1782768600,
                finished: false,
                participants: [
                  { team: { id: 900740, name: "1E" } },
                  { team: { id: 900741, name: "3A/3B/3C/3D/3F" } }
                ]
              },
              {
                blockId: "wc_75",
                seriesStartDateTimestamp: 1782676800,
                finished: false,
                participants: [
                  { team: { id: 900750, name: "2A" } },
                  { team: { id: 900751, name: "2B" } }
                ]
              },
              {
                blockId: "wc_76",
                seriesStartDateTimestamp: 1782842400,
                finished: false,
                participants: [
                  { team: { id: 900760, name: "2E" } },
                  { team: { id: 900761, name: "2I" } }
                ]
              },
              {
                blockId: "wc_77",
                seriesStartDateTimestamp: 1782856800,
                finished: false,
                participants: [
                  { team: { id: 900770, name: "1I" } },
                  { team: { id: 900771, name: "3C/3D/3F/3G/3H" } }
                ]
              },
              {
                blockId: "wc_78",
                seriesStartDateTimestamp: 1782784800,
                finished: false,
                participants: [
                  { team: { id: 900780, name: "1F" } },
                  { team: { id: 900781, name: "2C" } }
                ]
              },
              {
                blockId: "wc_79",
                seriesStartDateTimestamp: 1782871200,
                finished: false,
                participants: [
                  { team: { id: 900790, name: "1A" } },
                  { team: { id: 900791, name: "3C/3E/3F/3H/3I" } }
                ]
              },
              {
                blockId: "wc_80",
                seriesStartDateTimestamp: 1782925200,
                finished: false,
                participants: [
                  { team: { id: 900800, name: "1L" } },
                  { team: { id: 900801, name: "3E/3H/3I/3J/3K" } }
                ]
              },
              {
                blockId: "wc_81",
                seriesStartDateTimestamp: 1782939600,
                finished: false,
                participants: [
                  { team: { id: 900810, name: "G1" } },
                  { team: { id: 900811, name: "3A/3E/3H/3I/3J" } }
                ]
              },
              {
                blockId: "wc_82",
                seriesStartDateTimestamp: 1782954000,
                finished: false,
                participants: [
                  { team: { id: 900820, name: "1D" } },
                  { team: { id: 900821, name: "3B/3E/3F/3I/3J" } }
                ]
              },
              {
                blockId: "wc_83",
                seriesStartDateTimestamp: 1783036800,
                finished: false,
                participants: [
                  { team: { id: 900830, name: "2K" } },
                  { team: { id: 900831, name: "2L" } }
                ]
              },
              {
                blockId: "wc_84",
                seriesStartDateTimestamp: 1783022400,
                finished: false,
                participants: [
                  { team: { id: 900840, name: "H1" } },
                  { team: { id: 900841, name: "2J" } }
                ]
              },
              {
                blockId: "wc_85",
                seriesStartDateTimestamp: 1783051200,
                finished: false,
                participants: [
                  { team: { id: 900850, name: "1B" } },
                  { team: { id: 900851, name: "3E/3F/3G/3I/3J" } }
                ]
              },
              {
                blockId: "wc_86",
                seriesStartDateTimestamp: 1783119600,
                finished: false,
                participants: [
                  { team: { id: 900860, name: "1J" } },
                  { team: { id: 900861, name: "H2" } }
                ]
              },
              {
                blockId: "wc_87",
                seriesStartDateTimestamp: 1783132200,
                finished: false,
                participants: [
                  { team: { id: 900870, name: "1K" } },
                  { team: { id: 900871, name: "3D/3E/3I/3J/3L" } }
                ]
              },
              {
                blockId: "wc_88",
                seriesStartDateTimestamp: 1783105200,
                finished: false,
                participants: [
                  { team: { id: 900880, name: "2D" } },
                  { team: { id: 900881, name: "2G" } }
                ]
              }
            ]
          },
          {
            description: "Round of 16",
            type: 16,
            blocks: [
              {
                blockId: "wc_89",
                seriesStartDateTimestamp: 1783202400,
                finished: false,
                participants: [
                  { team: { id: 900890, name: "W74" } },
                  { team: { id: 900891, name: "W77" } }
                ]
              },
              {
                blockId: "wc_90",
                seriesStartDateTimestamp: 1783188000,
                finished: false,
                participants: [
                  { team: { id: 900900, name: "W73" } },
                  { team: { id: 900901, name: "W75" } }
                ]
              },
              {
                blockId: "wc_91",
                seriesStartDateTimestamp: 1783285200,
                finished: false,
                participants: [
                  { team: { id: 900910, name: "W76" } },
                  { team: { id: 900911, name: "W78" } }
                ]
              },
              {
                blockId: "wc_92",
                seriesStartDateTimestamp: 1783299600,
                finished: false,
                participants: [
                  { team: { id: 900920, name: "W79" } },
                  { team: { id: 900921, name: "W80" } }
                ]
              },
              {
                blockId: "wc_93",
                seriesStartDateTimestamp: 1783281600,
                finished: false,
                participants: [
                  { team: { id: 900930, name: "W83" } },
                  { team: { id: 900931, name: "W84" } }
                ]
              },
              {
                blockId: "wc_94",
                seriesStartDateTimestamp: 1783386000,
                finished: false,
                participants: [
                  { team: { id: 900940, name: "W81" } },
                  { team: { id: 900941, name: "W82" } }
                ]
              },
              {
                blockId: "wc_95",
                seriesStartDateTimestamp: 1783443600,
                finished: false,
                participants: [
                  { team: { id: 900950, name: "W86" } },
                  { team: { id: 900951, name: "W88" } }
                ]
              },
              {
                blockId: "wc_96",
                seriesStartDateTimestamp: 1783458000,
                finished: false,
                participants: [
                  { team: { id: 900960, name: "W85" } },
                  { team: { id: 900961, name: "W87" } }
                ]
              }
            ]
          },
          {
            description: "Quarter-finals",
            type: 8,
            blocks: [
              {
                blockId: "wc_97",
                seriesStartDateTimestamp: 1783630800,
                finished: false,
                participants: [
                  { team: { id: 900970, name: "W89" } },
                  { team: { id: 900971, name: "W90" } }
                ]
              },
              {
                blockId: "wc_98",
                seriesStartDateTimestamp: 1783713600,
                finished: false,
                participants: [
                  { team: { id: 900980, name: "W93" } },
                  { team: { id: 900981, name: "W94" } }
                ]
              },
              {
                blockId: "wc_99",
                seriesStartDateTimestamp: 1783807200,
                finished: false,
                participants: [
                  { team: { id: 900990, name: "W91" } },
                  { team: { id: 900991, name: "W92" } }
                ]
              },
              {
                blockId: "wc_100",
                seriesStartDateTimestamp: 1783821600,
                finished: false,
                participants: [
                  { team: { id: 901000, name: "W95" } },
                  { team: { id: 901001, name: "W96" } }
                ]
              }
            ]
          },
          {
            description: "Semi-finals",
            type: 4,
            blocks: [
              {
                blockId: "wc_101",
                seriesStartDateTimestamp: 1784059200,
                finished: false,
                participants: [
                  { team: { id: 901010, name: "W97" } },
                  { team: { id: 901011, name: "W98" } }
                ]
              },
              {
                blockId: "wc_102",
                seriesStartDateTimestamp: 1784145600,
                finished: false,
                participants: [
                  { team: { id: 901020, name: "W99" } },
                  { team: { id: 901021, name: "W100" } }
                ]
              }
            ]
          },
          {
            description: "3rd place",
            type: 3,
            blocks: [
              {
                blockId: "wc_103",
                seriesStartDateTimestamp: 1784412000,
                finished: false,
                participants: [
                  { team: { id: 901030, name: "L101" } },
                  { team: { id: 901031, name: "L102" } }
                ]
              }
            ]
          },
          {
            description: "Final",
            type: 2,
            blocks: [
              {
                blockId: "wc_104",
                seriesStartDateTimestamp: 1784491200,
                finished: false,
                participants: [
                  { team: { id: 901040, name: "W101" } },
                  { team: { id: 901041, name: "W102" } }
                ]
              }
            ]
          }
        ]
      }
    ]
  };
}

function parseRoundInfo(roundStr) {
  if (!roundStr) return undefined;
  const lower = roundStr.toLowerCase();
  
  let roundNum = 1;
  let name = roundStr;
  let slug = roundStr.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  
  if (lower.includes("group stage - 1") || lower.endsWith(" - 1") || lower === "group 1" || lower === "round 1") {
    roundNum = 1;
  } else if (lower.includes("group stage - 2") || lower.endsWith(" - 2") || lower === "group 2" || lower === "round 2") {
    roundNum = 2;
  } else if (lower.includes("group stage - 3") || lower.endsWith(" - 3") || lower === "group 3" || lower === "round 3") {
    roundNum = 3;
  } else if (lower.includes("32")) {
    roundNum = 32;
    name = "Round of 32";
    slug = "round-of-32";
  } else if (lower.includes("16")) {
    roundNum = 16;
    name = "Round of 16";
    slug = "round-of-16";
  } else if (lower.includes("quarter")) {
    roundNum = 8;
    name = "Quarter-finals";
    slug = "quarter-finals";
  } else if (lower.includes("semi")) {
    roundNum = 4;
    name = "Semi-finals";
    slug = "semi-finals";
  } else if (lower.includes("3rd") || lower.includes("third") || lower.includes("3-rd")) {
    roundNum = 3;
    name = "3rd Place Play-off";
    slug = "3rd-place";
  } else if (lower === "final" || lower === "finals") {
    roundNum = 2;
    name = "Final";
    slug = "final";
  } else {
    const roundMatch = roundStr.match(/\d+/);
    if (roundMatch) {
      roundNum = parseInt(roundMatch[0], 10);
    }
  }
  
  return {
    round: roundNum,
    name,
    slug
  };
}

function mapApiFootballFixturesToSofa(apiResponse) {
  const fixtures = apiResponse?.response || [];
  
  const events = fixtures.map((f) => {
    const apiStatus = f.fixture?.status?.short || "NS";
    let statusType = "notstarted";
    let statusCode = 0;
    let statusDesc = "Not Started";
    
    if (["1H", "2H", "HT", "ET", "P", "BT"].includes(apiStatus)) {
      statusType = "inprogress";
      statusCode = 12;
      statusDesc = "In Progress";
    } else if (["FT", "AET", "PEN"].includes(apiStatus)) {
      statusType = "finished";
      statusCode = 100;
      statusDesc = "Ended";
    } else if (["PST"].includes(apiStatus)) {
      statusType = "postponed";
      statusCode = 60;
      statusDesc = "Postponed";
    } else if (["CANC", "ABD"].includes(apiStatus)) {
      statusType = "canceled";
      statusCode = 90;
      statusDesc = "Canceled";
    }

    const startTimestamp = f.fixture?.timestamp || Math.floor(new Date(f.fixture?.date).getTime() / 1000);

    return {
      id: f.fixture?.id,
      slug: `${f.teams?.home?.name}-${f.teams?.away?.name}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      startTimestamp,
      status: {
        code: statusCode,
        description: statusDesc,
        type: statusType
      },
      homeTeam: {
        id: f.teams?.home?.id,
        name: f.teams?.home?.name,
        shortName: f.teams?.home?.name,
        slug: f.teams?.home?.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      },
      awayTeam: {
        id: f.teams?.away?.id,
        name: f.teams?.away?.name,
        shortName: f.teams?.away?.name,
        slug: f.teams?.away?.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      },
      homeScore: {
        current: f.goals?.home !== undefined && f.goals?.home !== null ? f.goals.home : null,
        display: f.goals?.home !== undefined && f.goals?.home !== null ? f.goals.home : null
      },
      awayScore: {
        current: f.goals?.away !== undefined && f.goals?.away !== null ? f.goals.away : null,
        display: f.goals?.away !== undefined && f.goals?.away !== null ? f.goals.away : null
      },
      roundInfo: parseRoundInfo(f.league?.round)
    };
  });

  return { events };
}

async function getFixtureTeamsFromDb(fixtureId, db) {
  let homeTeamId = null;
  let awayTeamId = null;
  try {
    const fixtureIdNum = Number(fixtureId);
    const query = isNaN(fixtureIdNum)
      ? { "matches.id": String(fixtureId) }
      : { $or: [{ "matches.id": String(fixtureId) }, { "matches.id": fixtureIdNum }] };
    const record = await db.collection("livematches").findOne(query);
    if (record) {
      const match = record.matches.find((m) => String(m.id) === String(fixtureId));
      if (match) {
        homeTeamId = match.home?.id;
        awayTeamId = match.away?.id;
      }
    }
  } catch (err) {
    console.error("Error finding home/away teams from DB:", err.message);
  }
  return { homeTeamId, awayTeamId };
}

async function getFixtureTeams(fixtureId, db) {
  let { homeTeamId, awayTeamId } = await getFixtureTeamsFromDb(fixtureId, db);
  if (!homeTeamId || !awayTeamId) {
    try {
      const apiKey = process.env.API_FOOTBALL_KEY;
      const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
      console.log(`[API-Football Proxy] Fetching fixture details to get team IDs for event ${fixtureId}`);
      const res = await axios.get(`${apiUrl}/fixtures`, {
        params: { id: fixtureId },
        headers: { "x-apisports-key": apiKey }
      });
      const f = res.data?.response?.[0];
      if (f) {
        homeTeamId = f.teams?.home?.id;
        awayTeamId = f.teams?.away?.id;
      }
    } catch (err) {
      console.error(`Error fetching fixture details for event ${fixtureId} to get team IDs:`, err.message);
    }
  }
  return { homeTeamId, awayTeamId };
}

async function getLastPlayedLineup(teamId, apiKey, apiUrl) {
  try {
    const res = await axios.get(`${apiUrl}/fixtures`, {
      params: { team: teamId, last: 3 },
      headers: { "x-apisports-key": apiKey }
    });
    const fixtures = res.data?.response || [];
    
    const lineupPromises = fixtures.map(fx => 
      axios.get(`${apiUrl}/fixtures/lineups`, {
        params: { fixture: fx.fixture?.id },
        headers: { "x-apisports-key": apiKey }
      }).catch(err => {
        console.error(`Error fetching lineup for fixture ${fx.fixture?.id}:`, err.message);
        return { data: { response: [] } };
      })
    );
    const lineupsResponses = await Promise.all(lineupPromises);
    
    for (let i = 0; i < fixtures.length; i++) {
      const lineupsList = lineupsResponses[i].data?.response || [];
      const teamLineup = lineupsList.find(item => Number(item.team?.id) === Number(teamId));
      if (teamLineup && teamLineup.startXI && teamLineup.startXI.length > 0) {
        return teamLineup;
      }
    }
  } catch (err) {
    console.error(`Error getting last played lineup for team ${teamId}:`, err.message);
  }
  return null;
}

async function fetchFromApiFootballAndMap(url) {
  // 1. Standings
  if (url.includes("/standings/total") || url.includes("/standings")) {
    const match = url.match(/\/unique-tournament\/(\d+)\/season\/(\d+)\/standings/);
    if (match) {
      const tournamentId = match[1];
      const mapInfo = LEAGUE_MAPPING[tournamentId];
      if (mapInfo) {
        const apiKey = process.env.API_FOOTBALL_KEY;
        const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
        
        const res = await axios.get(`${apiUrl}/standings`, {
          params: { league: mapInfo.apiFootballId, season: mapInfo.season },
          headers: { "x-apisports-key": apiKey }
        });
        
        const mapped = mapApiFootballStandingsToSofa(res.data);
        
        await connectDB();
        const db = mongoose.connection.db;
        if (mapped.standings) {
          for (const group of mapped.standings) {
            if (group.rows) {
              await Promise.all(group.rows.map(async (row) => {
                const arabicName = await getArabicNameFromDb(row.team.name, db);
                row.team.fieldTranslations = {
                  nameTranslation: { ar: arabicName },
                  shortNameTranslation: { ar: arabicName }
                };
              }));
            }
          }
        }
        return { data: mapped, contentType: "application/json" };
      }
    }
  }

  // 2. Statistics / Top scorers
  if (url.includes("/statistics") && url.includes("goals")) {
    const match = url.match(/\/unique-tournament\/(\d+)\/season\/(\d+)\/statistics/);
    if (match) {
      const tournamentId = match[1];
      const mapInfo = LEAGUE_MAPPING[tournamentId];
      if (mapInfo) {
        const apiKey = process.env.API_FOOTBALL_KEY;
        const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
        
        const res = await axios.get(`${apiUrl}/players/topscorers`, {
          params: { league: mapInfo.apiFootballId, season: mapInfo.season },
          headers: { "x-apisports-key": apiKey }
        });
        
        const mapped = mapApiFootballScorersToSofa(res.data);
        
        await connectDB();
        const db = mongoose.connection.db;
        if (mapped.results) {
          await Promise.all(mapped.results.map(async (row) => {
            const arabicPlayerName = await getArabicNameFromDb(row.player.name, db);
            row.player.fieldTranslations = {
              nameTranslation: { ar: arabicPlayerName },
              shortNameTranslation: { ar: arabicPlayerName }
            };
            
            const arabicTeamName = await getArabicNameFromDb(row.team.name, db);
            row.team.fieldTranslations = {
              nameTranslation: { ar: arabicTeamName },
              shortNameTranslation: { ar: arabicTeamName }
            };
          }));
        }
        return { data: mapped, contentType: "application/json" };
      }
    }
  }

  // 3. Fixtures / Match Center
  if (url.includes("/events/last/") || url.includes("/events/next/")) {
    const match = url.match(/\/unique-tournament\/(\d+)\/season\/(\d+)\/events\/(last|next)\/?(\d+)?/);
    if (match) {
      const tournamentId = match[1];
      const type = match[3];
      const page = match[4] ? parseInt(match[4], 10) : 0;
      const mapInfo = LEAGUE_MAPPING[tournamentId];
      if (mapInfo) {
        const apiKey = process.env.API_FOOTBALL_KEY;
        const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
        
        const params = {
          league: mapInfo.apiFootballId,
          season: mapInfo.season,
        };
        
        const res = await axios.get(`${apiUrl}/fixtures`, {
          params,
          headers: { "x-apisports-key": apiKey }
        });
        
        const mapped = mapApiFootballFixturesToSofa(res.data);
        
        let filteredEvents = [...(mapped.events || [])];
        
        if (type === "last") {
          // Finished matches
          filteredEvents = filteredEvents.filter(e => e.status?.type === "finished");
          // Sort chronologically descending (most recent first)
          filteredEvents.sort((a, b) => (b.startTimestamp || 0) - (a.startTimestamp || 0));
        } else {
          // Upcoming and in-progress matches
          filteredEvents = filteredEvents.filter(e => e.status?.type !== "finished");
          // Sort chronologically ascending (soonest first)
          filteredEvents.sort((a, b) => (a.startTimestamp || 0) - (b.startTimestamp || 0));
        }
        
        // Paginate: 15 events per page
        const pageSize = 15;
        const startIndex = page * pageSize;
        const endIndex = startIndex + pageSize;
        const slicedEvents = filteredEvents.slice(startIndex, endIndex);
        
        await connectDB();
        const db = mongoose.connection.db;
        await Promise.all(slicedEvents.map(async (event) => {
          const homeArabic = await getArabicNameFromDb(event.homeTeam.name, db);
          event.homeTeam.fieldTranslations = {
            nameTranslation: { ar: homeArabic },
            shortNameTranslation: { ar: homeArabic }
          };
          
          const awayArabic = await getArabicNameFromDb(event.awayTeam.name, db);
          event.awayTeam.fieldTranslations = {
            nameTranslation: { ar: awayArabic },
            shortNameTranslation: { ar: awayArabic }
          };
        }));

        return { data: { events: slicedEvents }, contentType: "application/json" };
      }
    }
  }

  // 3.1. Cup Trees (Knockout Bracket)
  if (url.includes("/cuptrees")) {
    return { data: getMockCupTrees(), contentType: "application/json" };
  }

  // 4. Seasons
  if (url.includes("/seasons")) {
    const match = url.match(/\/unique-tournament\/(\d+)\/seasons/);
    if (match) {
      const tournamentId = match[1];
      const mapInfo = LEAGUE_MAPPING[tournamentId];
      if (mapInfo) {
        const year = mapInfo.season;
        const data = {
          seasons: [
            {
              name: `${year}/${year + 1}`,
              year: `${year}/${year + 1}`,
              id: mapInfo.season
            }
          ]
        };
        return { data, contentType: "application/json" };
      }
    }
  }

  // 5. Images (Public CDN)
  if (url.includes("/image")) {
    let cdnUrl = "";
    if (url.includes("/team/")) {
      const match = url.match(/\/team\/(\d+)\/image/);
      if (match) cdnUrl = `https://media.api-sports.io/football/teams/${match[1]}.png`;
    } else if (url.includes("/player/")) {
      const match = url.match(/\/player\/(\d+)\/image/);
      if (match) cdnUrl = `https://media.api-sports.io/football/players/${match[1]}.png`;
    } else if (url.includes("/unique-tournament/")) {
      const match = url.match(/\/unique-tournament\/(\d+)\/image/);
      if (match && LEAGUE_MAPPING[match[1]]) {
        cdnUrl = `https://media.api-sports.io/football/leagues/${LEAGUE_MAPPING[match[1]].apiFootballId}.png`;
      }
    }
    
    if (cdnUrl) {
      const res = await axios.get(cdnUrl, { responseType: "arraybuffer", timeout: 8000 });
      return {
        data: res.data,
        contentType: res.headers["content-type"] || "image/png"
      };
    }
  }

  // 6. Team Info
  if (url.includes("/team/") && !url.includes("/image") && !url.includes("/events/") && !url.includes("/details") && !url.includes("/trophies") && !url.includes("/transfers") && !url.includes("/players") && !url.includes("/missing-players") && !url.includes("/unique-tournaments") && !url.includes("/statistics")) {
    const match = url.match(/\/team\/(\d+)$/);
    if (match) {
      const teamId = match[1];
      const apiKey = process.env.API_FOOTBALL_KEY;
      const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
      
      console.log(`[API-Football Proxy] Fetching team info for team ${teamId}`);
      const res = await axios.get(`${apiUrl}/teams`, {
        params: { id: teamId },
        headers: { "x-apisports-key": apiKey }
      });
      
      const mapped = mapApiFootballTeamToSofa(res.data);
      
      await connectDB();
      const db = mongoose.connection.db;
      if (mapped.team) {
        const arabicName = await getArabicNameFromDb(mapped.team.name, db);
        mapped.team.fieldTranslations = {
          nameTranslation: { ar: arabicName },
          shortNameTranslation: { ar: arabicName }
        };
        
        if (mapped.team.country?.name) {
          const countryArabic = await getArabicNameFromDb(mapped.team.country.name, db);
          mapped.team.country.fieldTranslations = {
            nameTranslation: { ar: countryArabic }
          };
        }
      }
      
      return { data: mapped, contentType: "application/json" };
    }
  }

  // 7. Team Events (Last / Next)
  if (url.includes("/team/") && url.includes("/events/")) {
    const match = url.match(/\/team\/(\d+)\/events\/(last|next)\//);
    if (match) {
      const teamId = match[1];
      const type = match[2];
      const apiKey = process.env.API_FOOTBALL_KEY;
      const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
      
      console.log(`[API-Football Proxy] Fetching team fixtures for team ${teamId}, type ${type}`);
      const params = { team: teamId };
      if (type === "last") {
        params.status = "FT-AET-PEN";
        params.last = 15;
      } else {
        params.status = "NS";
        params.next = 15;
      }
      
      const res = await axios.get(`${apiUrl}/fixtures`, {
        params,
        headers: { "x-apisports-key": apiKey }
      });
      
      const mapped = mapApiFootballFixturesToSofa(res.data);
      
      await connectDB();
      const db = mongoose.connection.db;
      if (mapped.events) {
        await Promise.all(mapped.events.map(async (event) => {
          const homeArabic = await getArabicNameFromDb(event.homeTeam.name, db);
          event.homeTeam.fieldTranslations = {
            nameTranslation: { ar: homeArabic },
            shortNameTranslation: { ar: homeArabic }
          };
          
          const awayArabic = await getArabicNameFromDb(event.awayTeam.name, db);
          event.awayTeam.fieldTranslations = {
            nameTranslation: { ar: awayArabic },
            shortNameTranslation: { ar: awayArabic }
          };
        }));
      }
      
      return { data: mapped, contentType: "application/json" };
    }
  }

  // 7.1. Team Players (Squad list)
  if (url.includes("/team/") && url.includes("/players")) {
    const match = url.match(/\/team\/(\d+)\/players/);
    if (match) {
      const teamId = match[1];
      const apiKey = process.env.API_FOOTBALL_KEY;
      const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
      
      console.log(`[API-Football Proxy] Fetching team players for team ${teamId}`);
      const res = await axios.get(`${apiUrl}/players/squads`, {
        params: { team: teamId },
        headers: { "x-apisports-key": apiKey }
      });
      
      const mapped = mapApiFootballSquadToSofa(res.data);
      
      await connectDB();
      const db = mongoose.connection.db;
      if (mapped.players) {
        await Promise.all(mapped.players.map(async (entry) => {
          const arabicPlayerName = await getArabicNameFromDb(entry.player.name, db);
          entry.player.fieldTranslations = {
            nameTranslation: { ar: arabicPlayerName },
            shortNameTranslation: { ar: arabicPlayerName }
          };
        }));
      }
      
      return { data: mapped, contentType: "application/json" };
    }
  }

  // 7.2. Team Unique Tournaments (Leagues)
  if (url.includes("/team/") && url.includes("/unique-tournaments")) {
    const match = url.match(/\/team\/(\d+)\/unique-tournaments/);
    if (match) {
      const teamId = match[1];
      const apiKey = process.env.API_FOOTBALL_KEY;
      const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
      
      console.log(`[API-Football Proxy] Fetching team tournaments for team ${teamId}`);
      const res = await axios.get(`${apiUrl}/leagues`, {
        params: { team: teamId },
        headers: { "x-apisports-key": apiKey }
      });
      
      await connectDB();
      const db = mongoose.connection.db;
      const mapped = await mapApiFootballLeaguesToSofa(res.data, db);
      
      return { data: mapped, contentType: "application/json" };
    }
  }

  // 7.3. Team Statistics (Overall team stats for a league/season)
  if (url.includes("/team/") && url.includes("/statistics/overall")) {
    const match = url.match(/\/team\/(\d+)\/unique-tournament\/(\d+)\/season\/(\d+)\/statistics\/overall/);
    if (match) {
      const teamId = match[1];
      const tournamentId = match[2];
      const seasonId = match[3];
      
      const mapInfo = LEAGUE_MAPPING[tournamentId];
      if (mapInfo) {
        const apiKey = process.env.API_FOOTBALL_KEY;
        const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
        
        console.log(`[API-Football Proxy] Fetching team stats for team ${teamId}, tournament ${tournamentId}`);
        const res = await axios.get(`${apiUrl}/teams/statistics`, {
          params: { team: teamId, league: mapInfo.apiFootballId, season: mapInfo.season },
          headers: { "x-apisports-key": apiKey }
        });
        
        const mapped = mapApiFootballTeamStatsToSofa(res.data);
        return { data: mapped, contentType: "application/json" };
      }
    }
  }

  // 7.4. Event Details (Match Meta)
  if (url.includes("/event/") && !url.includes("/lineups") && !url.includes("/incidents") && !url.includes("/statistics") && !url.includes("/managers") && !url.includes("/graph") && !url.includes("/best-players") && !url.includes("/h2h") && !url.includes("/odds")) {
    const match = url.match(/\/event\/(\d+)$/);
    if (match) {
      const eventId = match[1];
      const apiKey = process.env.API_FOOTBALL_KEY;
      const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
      
      console.log(`[API-Football Proxy] Fetching event info for event ${eventId}`);
      const res = await axios.get(`${apiUrl}/fixtures`, {
        params: { id: eventId },
        headers: { "x-apisports-key": apiKey }
      });
      
      const f = res.data?.response?.[0];
      if (!f) return { data: { event: null }, contentType: "application/json" };
      
      const apiStatus = f.fixture?.status?.short || "NS";
      let statusType = "notstarted";
      let statusCode = 0;
      let statusDesc = "Not Started";
      
      if (["1H", "2H", "HT", "ET", "P", "BT"].includes(apiStatus)) {
        statusType = "inprogress";
        statusCode = 12;
        statusDesc = f.fixture?.status?.long || "In Progress";
      } else if (["FT", "AET", "PEN"].includes(apiStatus)) {
        statusType = "finished";
        statusCode = 100;
        statusDesc = "Ended";
      } else if (["PST"].includes(apiStatus)) {
        statusType = "postponed";
        statusCode = 60;
        statusDesc = "Postponed";
      } else if (["CANC", "ABD"].includes(apiStatus)) {
        statusType = "canceled";
        statusCode = 90;
        statusDesc = "Canceled";
      }
      
      const sofaTournamentId = REVERSE_LEAGUE_MAPPING[f.league?.id] || String(f.league?.id);
      
      const event = {
        id: f.fixture?.id,
        startTimestamp: f.fixture?.timestamp || Math.floor(new Date(f.fixture?.date).getTime() / 1000),
        status: {
          code: statusCode,
          description: statusDesc,
          type: statusType
        },
        homeTeam: {
          id: f.teams?.home?.id,
          name: f.teams?.home?.name,
          shortName: f.teams?.home?.name,
          slug: f.teams?.home?.name ? f.teams.home.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") : "",
        },
        awayTeam: {
          id: f.teams?.away?.id,
          name: f.teams?.away?.name,
          shortName: f.teams?.away?.name,
          slug: f.teams?.away?.name ? f.teams.away.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") : "",
        },
        homeScore: {
          current: f.goals?.home !== undefined && f.goals?.home !== null ? f.goals.home : null,
          display: f.goals?.home !== undefined && f.goals?.home !== null ? f.goals.home : null
        },
        awayScore: {
          current: f.goals?.away !== undefined && f.goals?.away !== null ? f.goals.away : null,
          display: f.goals?.away !== undefined && f.goals?.away !== null ? f.goals.away : null
        },
        referee: f.fixture?.referee ? { name: f.fixture.referee.split(",")[0].trim() } : null,
        venue: f.fixture?.venue ? { name: f.fixture.venue.name } : null,
        tournament: {
          uniqueTournament: {
            id: Number(sofaTournamentId),
            name: f.league?.name
          }
        },
        season: {
          id: f.league?.season
        }
      };
      
      await connectDB();
      const db = mongoose.connection.db;
      
      const homeArabic = await getArabicNameFromDb(event.homeTeam.name, db);
      event.homeTeam.fieldTranslations = {
        nameTranslation: { ar: homeArabic },
        shortNameTranslation: { ar: homeArabic }
      };
      
      const awayArabic = await getArabicNameFromDb(event.awayTeam.name, db);
      event.awayTeam.fieldTranslations = {
        nameTranslation: { ar: awayArabic },
        shortNameTranslation: { ar: awayArabic }
      };
      
      if (event.tournament?.uniqueTournament) {
        const tournamentArabic = await getArabicNameFromDb(event.tournament.uniqueTournament.name, db);
        event.tournament.uniqueTournament.fieldTranslations = {
          nameTranslation: { ar: tournamentArabic }
        };
      }
      
      return { data: { event }, contentType: "application/json" };
    }
  }

  // 7.5. Event Lineups
  if (url.includes("/event/") && url.includes("/lineups")) {
    const match = url.match(/\/event\/(\d+)\/lineups/);
    if (match) {
      const eventId = match[1];
      const apiKey = process.env.API_FOOTBALL_KEY;
      const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
      
      console.log(`[API-Football Proxy] Fetching lineups for event ${eventId}`);
      const res = await axios.get(`${apiUrl}/fixtures/lineups`, {
        params: { fixture: eventId },
        headers: { "x-apisports-key": apiKey }
      });
      
      const list = res.data?.response || [];
      
      await connectDB();
      const db = mongoose.connection.db;
      
      let isFallback = false;
      let confirmed = true;
      let apiHomeLineup = null;
      let apiAwayLineup = null;
      
      const mapLineupPlayer = (p, isSub) => {
        return {
          player: {
            id: p.player?.id || Math.floor(Math.random() * 100000),
            name: p.player?.name,
            shortName: p.player?.name,
            position: p.player?.pos || "M"
          },
          shirtNumber: p.player?.number || null,
          substitute: isSub,
          rating: null
        };
      };
      
      const mapTeamLineup = async (apiTeam) => {
        if (!apiTeam) return { formation: "", players: [] };
        
        const startPlayers = await Promise.all((apiTeam.startXI || []).map(async (p) => {
          const mapped = mapLineupPlayer(p, false);
          const arName = await getArabicNameFromDb(mapped.player.name, db);
          mapped.player.fieldTranslations = {
            nameTranslation: { ar: arName },
            shortNameTranslation: { ar: arName }
          };
          return mapped;
        }));
        
        const subPlayers = await Promise.all((apiTeam.substitutes || []).map(async (p) => {
          const mapped = mapLineupPlayer(p, true);
          const arName = await getArabicNameFromDb(mapped.player.name, db);
          mapped.player.fieldTranslations = {
            nameTranslation: { ar: arName },
            shortNameTranslation: { ar: arName }
          };
          return mapped;
        }));
        
        return {
          formation: apiTeam.formation || "",
          players: [...startPlayers, ...subPlayers],
          missingPlayers: []
        };
      };

      if (list.length === 0) {
        // Fetch last played lineups as fallback
        const { homeTeamId, awayTeamId } = await getFixtureTeams(eventId, db);
        if (homeTeamId && awayTeamId) {
          isFallback = true;
          confirmed = false;
          console.log(`[API-Football Proxy] Lineup empty for event ${eventId}. Fetching fallbacks for teams ${homeTeamId} & ${awayTeamId}`);
          const [homeLineup, awayLineup] = await Promise.all([
            getLastPlayedLineup(homeTeamId, apiKey, apiUrl),
            getLastPlayedLineup(awayTeamId, apiKey, apiUrl)
          ]);
          apiHomeLineup = homeLineup;
          apiAwayLineup = awayLineup;
        }
      } else {
        const { homeTeamId, awayTeamId } = await getFixtureTeamsFromDb(eventId, db);
        if (homeTeamId && awayTeamId) {
          apiHomeLineup = list.find(item => Number(item.team?.id) === Number(homeTeamId));
          apiAwayLineup = list.find(item => Number(item.team?.id) === Number(awayTeamId));
        }
        if (!apiHomeLineup) apiHomeLineup = list[0];
        if (!apiAwayLineup) apiAwayLineup = list[1] || list[0];
      }
      
      const home = await mapTeamLineup(apiHomeLineup);
      const away = await mapTeamLineup(apiAwayLineup);
      
      return {
        data: {
          confirmed: isFallback ? false : confirmed,
          isFallback,
          home,
          away
        },
        contentType: "application/json"
      };
    }
  }

  // 7.6. Event Managers
  if (url.includes("/event/") && url.includes("/managers")) {
    const match = url.match(/\/event\/(\d+)\/managers/);
    if (match) {
      const eventId = match[1];
      const apiKey = process.env.API_FOOTBALL_KEY;
      const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
      
      console.log(`[API-Football Proxy] Fetching managers for event ${eventId}`);
      const res = await axios.get(`${apiUrl}/fixtures/lineups`, {
        params: { fixture: eventId },
        headers: { "x-apisports-key": apiKey }
      });
      
      const list = res.data?.response || [];
      if (list.length === 0) {
        return { data: { homeManager: null, awayManager: null }, contentType: "application/json" };
      }
      
      await connectDB();
      const db = mongoose.connection.db;
      const { homeTeamId, awayTeamId } = await getFixtureTeamsFromDb(eventId, db);
      
      let apiHomeLineup = null;
      let apiAwayLineup = null;
      
      if (homeTeamId && awayTeamId) {
        apiHomeLineup = list.find(item => Number(item.team?.id) === Number(homeTeamId));
        apiAwayLineup = list.find(item => Number(item.team?.id) === Number(awayTeamId));
      }
      
      if (!apiHomeLineup) apiHomeLineup = list[0];
      if (!apiAwayLineup) apiAwayLineup = list[1] || list[0];
      
      const homeCoach = apiHomeLineup?.coach || {};
      const awayCoach = apiAwayLineup?.coach || {};
      
      const homeManagerAr = homeCoach.name ? await getArabicNameFromDb(homeCoach.name, db) : null;
      const awayManagerAr = awayCoach.name ? await getArabicNameFromDb(awayCoach.name, db) : null;
      
      return {
        data: {
          homeManager: homeCoach.name ? {
            id: homeCoach.id || 1,
            name: homeCoach.name,
            fieldTranslations: { nameTranslation: { ar: homeManagerAr } }
          } : null,
          awayManager: awayCoach.name ? {
            id: awayCoach.id || 2,
            name: awayCoach.name,
            fieldTranslations: { nameTranslation: { ar: awayManagerAr } }
          } : null
        },
        contentType: "application/json"
      };
    }
  }

  // 7.7. Event Incidents (Match Timeline)
  if (url.includes("/event/") && url.includes("/incidents")) {
    const match = url.match(/\/event\/(\d+)\/incidents/);
    if (match) {
      const eventId = match[1];
      const apiKey = process.env.API_FOOTBALL_KEY;
      const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
      
      console.log(`[API-Football Proxy] Fetching incidents for event ${eventId}`);
      const res = await axios.get(`${apiUrl}/fixtures/events`, {
        params: { fixture: eventId },
        headers: { "x-apisports-key": apiKey }
      });
      
      await connectDB();
      const db = mongoose.connection.db;
      const { homeTeamId, awayTeamId } = await getFixtureTeamsFromDb(eventId, db);
      
      const sortedEvents = (res.data?.response || []).sort((a, b) => {
        const timeA = (a.time?.elapsed || 0) + (a.time?.extra || 0) * 0.1;
        const timeB = (b.time?.elapsed || 0) + (b.time?.extra || 0) * 0.1;
        return timeA - timeB;
      });
      
      const incidents = [];
      let homeScore = 0;
      let awayScore = 0;
      let addedHalfTimeSeparator = false;
      
      for (const e of sortedEvents) {
        const isHome = homeTeamId ? Number(e.team?.id) === Number(homeTeamId) : false;
        const elapsed = e.time?.elapsed || 0;
        
        if (elapsed > 45 && !addedHalfTimeSeparator) {
          incidents.push({
            incidentType: "period",
            text: "نهاية الشوط الأول",
            homeScore,
            awayScore,
            time: 45
          });
          addedHalfTimeSeparator = true;
        }
        
        if (e.type?.toLowerCase() === "goal") {
          if (isHome) homeScore++;
          else awayScore++;
          
          let incidentClass = "regular";
          if (e.detail?.toLowerCase().includes("penalty")) incidentClass = "penalty";
          else if (e.detail?.toLowerCase().includes("own goal")) incidentClass = "ownGoal";
          
          const scorerAr = e.player?.name ? await getArabicNameFromDb(e.player.name, db) : "";
          const assistAr = e.assist?.name ? await getArabicNameFromDb(e.assist.name, db) : null;
          
          incidents.push({
            incidentType: "goal",
            isHome,
            time: elapsed,
            addedTime: e.time?.extra || null,
            incidentClass,
            player: {
              id: e.player?.id || Math.floor(Math.random() * 100000),
              name: e.player?.name || "Player",
              shortName: e.player?.name || "Player",
              fieldTranslations: { nameTranslation: { ar: scorerAr } }
            },
            assist1: e.assist?.name ? {
              id: e.assist?.id || Math.floor(Math.random() * 100000),
              name: e.assist?.name,
              shortName: e.assist?.name,
              fieldTranslations: { nameTranslation: { ar: assistAr } }
            } : null,
            homeScore,
            awayScore
          });
        } else if (e.type?.toLowerCase() === "card") {
          let incidentClass = "yellow";
          if (e.detail?.toLowerCase().includes("red")) {
            incidentClass = e.detail?.toLowerCase().includes("second") ? "yellowRed" : "red";
          }
          
          const playerAr = e.player?.name ? await getArabicNameFromDb(e.player.name, db) : "";
          
          incidents.push({
            incidentType: "card",
            isHome,
            time: elapsed,
            incidentClass,
            player: {
              id: e.player?.id || Math.floor(Math.random() * 100000),
              name: e.player?.name || "Player",
              shortName: e.player?.name || "Player",
              fieldTranslations: { nameTranslation: { ar: playerAr } }
            }
          });
        } else if (e.type?.toLowerCase() === "subst" || e.type?.toLowerCase() === "substitution") {
          const playerInAr = e.assist?.name ? await getArabicNameFromDb(e.assist.name, db) : "";
          const playerOutAr = e.player?.name ? await getArabicNameFromDb(e.player.name, db) : "";
          
          incidents.push({
            incidentType: "substitution",
            isHome,
            time: elapsed,
            playerIn: {
              id: e.assist?.id || Math.floor(Math.random() * 100000),
              name: e.assist?.name || "Player In",
              shortName: e.assist?.name || "Player In",
              fieldTranslations: { nameTranslation: { ar: playerInAr } }
            },
            playerOut: {
              id: e.player?.id || Math.floor(Math.random() * 100000),
              name: e.player?.name || "Player Out",
              shortName: e.player?.name || "Player Out",
              fieldTranslations: { nameTranslation: { ar: playerOutAr } }
            }
          });
        }
      }
      
      if (!addedHalfTimeSeparator) {
        incidents.push({
          incidentType: "period",
          text: "الشوط الأول",
          homeScore,
          awayScore,
          time: 45
        });
      }
      
      incidents.push({
        incidentType: "period",
        text: "نهاية المباراة",
        homeScore,
        awayScore,
        time: 90
      });
      
      return {
        data: { incidents: incidents.reverse() },
        contentType: "application/json"
      };
    }
  }

  // 7.8. Event Statistics (Match-level)
  if (url.includes("/event/") && url.includes("/statistics")) {
    const match = url.match(/\/event\/(\d+)\/statistics/);
    if (match) {
      const eventId = match[1];
      const apiKey = process.env.API_FOOTBALL_KEY;
      const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
      
      console.log(`[API-Football Proxy] Fetching match statistics for event ${eventId}`);
      const res = await axios.get(`${apiUrl}/fixtures/statistics`, {
        params: { fixture: eventId },
        headers: { "x-apisports-key": apiKey }
      });
      
      const list = res.data?.response || [];
      if (list.length === 0) {
        return { data: { statistics: { home: null, away: null } }, contentType: "application/json" };
      }
      
      await connectDB();
      const db = mongoose.connection.db;
      const { homeTeamId, awayTeamId } = await getFixtureTeamsFromDb(eventId, db);
      
      const getStatValue = (statsList, typeStr) => {
        const item = statsList.find(s => s.type?.toLowerCase() === typeStr.toLowerCase());
        if (!item || item.value === null || item.value === undefined) return 0;
        if (typeof item.value === "string") {
          return parseInt(item.value.replace("%", ""), 10) || 0;
        }
        return item.value;
      };
      
      const getTeamStats = (teamId) => {
        const entry = list.find(item => Number(item.team?.id) === Number(teamId));
        if (!entry) return null;
        const statsList = entry.statistics || [];
        return {
          possession: getStatValue(statsList, "Ball Possession"),
          totalShots: getStatValue(statsList, "Total Shots"),
          shotsOnGoal: getStatValue(statsList, "Shots on Goal"),
          shotsOffGoal: getStatValue(statsList, "Shots off Goal"),
          fouls: getStatValue(statsList, "Fouls"),
          corners: getStatValue(statsList, "Corner Kicks"),
          offsides: getStatValue(statsList, "Offsides"),
          yellowCards: getStatValue(statsList, "Yellow Cards"),
          redCards: getStatValue(statsList, "Red Cards"),
          saves: getStatValue(statsList, "Goalkeeper Saves"),
          passes: getStatValue(statsList, "Total passes"),
          accuratePasses: getStatValue(statsList, "Passes accurate")
        };
      };
      
      const homeStats = getTeamStats(homeTeamId) || (list[0] ? getTeamStats(list[0].team?.id) : null);
      const awayStats = getTeamStats(awayTeamId) || (list[1] ? getTeamStats(list[1].team?.id) : null);
      
      return {
        data: {
          statistics: {
            home: homeStats,
            away: awayStats
          }
        },
        contentType: "application/json"
      };
    }
  }

  // 7.9. Event H2H
  if (url.includes("/event/") && url.includes("/h2h")) {
    const match = url.match(/\/event\/(\d+)\/h2h/);
    if (match) {
      const eventId = match[1];
      await connectDB();
      const db = mongoose.connection.db;
      const { homeTeamId, awayTeamId } = await getFixtureTeamsFromDb(eventId, db);
      
      if (!homeTeamId || !awayTeamId) {
        return { data: { teamDuel: null }, contentType: "application/json" };
      }
      
      const apiKey = process.env.API_FOOTBALL_KEY;
      const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
      
      console.log(`[API-Football Proxy] Fetching head-to-head for teams ${homeTeamId} vs ${awayTeamId}`);
      const res = await axios.get(`${apiUrl}/fixtures/headtohead`, {
        params: { h2h: `${homeTeamId}-${awayTeamId}` },
        headers: { "x-apisports-key": apiKey }
      });
      
      const list = res.data?.response || [];
      let homeWins = 0;
      let awayWins = 0;
      let draws = 0;
      
      for (const m of list) {
        if (m.teams?.home?.id === Number(homeTeamId)) {
          if (m.goals?.home > m.goals?.away) homeWins++;
          else if (m.goals?.home < m.goals?.away) awayWins++;
          else draws++;
        } else {
          if (m.goals?.home > m.goals?.away) awayWins++;
          else if (m.goals?.home < m.goals?.away) homeWins++;
          else draws++;
        }
      }
      
      return {
        data: {
          teamDuel: {
            homeWins,
            awayWins,
            draws
          }
        },
        contentType: "application/json"
      };
    }
  }

  // 7.10. Graceful stubs for event graph/best-players/odds
  if (url.includes("/event/")) {
    let data = {};
    if (url.includes("/graph")) data = { graphPoints: [] };
    else if (url.includes("/best-players")) data = { bestHomeTeamPlayers: [], bestAwayTeamPlayers: [] };
    else if (url.includes("/odds")) data = { markets: [] };
    
    return { data, contentType: "application/json" };
  }

  // 8. Catch-all stubs for other team sub-tabs to fail gracefully
  if (url.includes("/team/")) {
    let data = {};
    if (url.includes("/trophies")) data = { trophies: [] };
    else if (url.includes("/transfers")) data = { transfers: [] };
    else if (url.includes("/players")) data = { players: [] };
    else if (url.includes("/missing-players")) data = { missingPlayers: [] };
    else if (url.includes("/unique-tournaments")) data = { uniqueTournaments: [] };
    else if (url.includes("/statistics")) data = { statistics: {} };
    
    return { data, contentType: "application/json" };
  }

  throw new Error("Unsupported SofaScore URL pattern");
}

function getCacheTTL(url) {
  if (url.includes('/image')) {
    return 86400 * 30; // 30 days for images
  }
  
  // Check if it's World Cup 2026 (unique-tournament/16)
  const isWorldCup = url.includes('/unique-tournament/16/') || url.includes('/unique-tournament/16?');

  if (url.includes('/standings')) {
    if (isWorldCup) {
      return 3600; // 1 hour for World Cup standings
    }
    return 3600 * 6; // 6 hours for standings
  }
  if (url.includes('/statistics')) {
    if (isWorldCup) {
      return 3600; // 1 hour for World Cup stats
    }
    return 3600 * 6; // 6 hours for stats
  }
  if (url.includes('/events/')) {
    if (isWorldCup) {
      return 600; // 10 minutes for World Cup fixtures (so live scores update fast)
    }
    return 1800; // 30 minutes for fixtures
  }
  return 3600;
}

export async function fetchFromSofaScore(url, opts = {}) {
  const isImage = url.includes('/image');

  // 1. Try to read from MongoDB cache first (skip for images to prevent cache conflicts)
  if (!isImage) {
    try {
      await connectDB();
      const cached = await SofaCache.findOne({ url });
      if (cached) {
        if (new Date() < new Date(cached.expiresAt)) {
          let returnData = cached.data;
          if (cached.dataType === 'binary' && cached.data) {
            if (Buffer.isBuffer(cached.data)) {
              returnData = cached.data;
            } else if (cached.data.buffer && Buffer.isBuffer(cached.data.buffer)) {
              returnData = cached.data.buffer;
            } else {
              returnData = Buffer.from(cached.data);
            }
          }
          return {
            data: returnData,
            contentType: cached.contentType,
            fromCache: true
          };
        }
      }
    } catch (dbErr) {
      console.error("[SofaScore Cache Read Error]", dbErr.message);
    }
  }

  // 2. Fetch from API-Football and cache it
  try {
    const result = await fetchFromApiFootballAndMap(url);
    if (result && result.data) {
      if (!isImage) {
        try {
          const ttl = getCacheTTL(url);
          const expiresAt = new Date(Date.now() + ttl * 1000);
          await connectDB();
          await SofaCache.findOneAndUpdate(
            { url },
            {
              url,
              data: result.data,
              dataType: opts.responseType === "arraybuffer" ? "binary" : "json",
              contentType: result.contentType,
              expiresAt,
            },
            { upsert: true, returnDocument: 'after' }
          );
        } catch (cacheErr) {
          console.error("[SofaScore Cache Write Error]", cacheErr.message);
        }
      }
      return result;
    }
  } catch (err) {
    console.error(`[API-Football Proxy Fail] for ${url}:`, err.message);
  }

  throw new Error("SofaScore proxy fetching is disabled / failed");
}

export async function fetchSofaScoreEvents(date) {
  return { events: [] };
}
