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
  
  for (const entry of list) {
    const apiLeagueId = entry.league.id;
    const sofaId = REVERSE_LEAGUE_MAPPING[apiLeagueId];
    if (sofaId) {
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
      }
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
    const match = url.match(/\/unique-tournament\/(\d+)\/season\/(\d+)\/events\/(last|next)\//);
    if (match) {
      const tournamentId = match[1];
      const type = match[3];
      const mapInfo = LEAGUE_MAPPING[tournamentId];
      if (mapInfo) {
        const apiKey = process.env.API_FOOTBALL_KEY;
        const apiUrl = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
        
        const params = {
          league: mapInfo.apiFootballId,
          season: mapInfo.season,
        };
        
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
        params: { team: teamId, season: 2025 },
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
      if (list.length === 0) {
        return { data: { home: { players: [] }, away: { players: [] }, confirmed: false }, contentType: "application/json" };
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
      
      const home = await mapTeamLineup(apiHomeLineup);
      const away = await mapTeamLineup(apiAwayLineup);
      
      return {
        data: {
          confirmed: true,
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
  if (url.includes('/standings')) {
    return 3600 * 6; // 6 hours for standings
  }
  if (url.includes('/statistics')) {
    return 3600 * 6; // 6 hours for stats
  }
  if (url.includes('/events/')) {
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
