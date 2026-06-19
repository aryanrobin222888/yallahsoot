export const groupMatches = (matchesArray) => {
  if (!matchesArray || !Array.isArray(matchesArray)) return [];

  const matchesByTournament = matchesArray.reduce((acc, match) => {
    // CASE A: Raw Match Data
    if (match.tournament) {
      const tournament = match.tournament;
      let uniqueTournament = tournament.uniqueTournament;
      let key = uniqueTournament ? uniqueTournament.id : tournament.id;

      // Handle World Cup override (from ID 1 to 16)
      if (
        key === 1 &&
        (match.league === "كأس العالم" ||
          tournament.name?.includes("World Cup") ||
          tournament.nameAr?.includes("كأس العالم"))
      ) {
        key = 16;
        if (uniqueTournament) {
          uniqueTournament = { ...uniqueTournament, id: 16 };
        }
      }

      if (!acc[key]) {
        acc[key] = {
          info: {
            name: uniqueTournament
              ? uniqueTournament.name
              : tournament.name,
            category: uniqueTournament
              ? uniqueTournament.category
              : tournament.category,
            uniqueTournament: uniqueTournament,
            fieldTranslations: uniqueTournament
              ? uniqueTournament.fieldTranslations
              : tournament.fieldTranslations,
          },
          matches: [],
        };
      }
      const updatedMatch = {
        ...match,
        tournamentId: key,
        tournament: {
          ...tournament,
          uniqueTournament: uniqueTournament,
        },
      };
      acc[key].matches.push(updatedMatch);
      return acc;
    }

    // CASE B: Saved Match Data
    if (match.league) {
      let tId = match.tournamentId;
      // Handle World Cup override (from ID 1 to 16)
      if (
        match.league === "كأس العالم" ||
        tId === 1 ||
        String(match.league).includes("كأس العالم")
      ) {
        tId = 16;
      }
      const key = tId || match.league;

      if (!acc[key]) {
        acc[key] = {
          info: {
            name: match.league,
            category: { name: "Live Selection" },
            uniqueTournament: tId
              ? { id: tId }
              : undefined,
            fieldTranslations: undefined,
          },
          matches: [],
        };
      }
      const updatedMatch = { ...match, tournamentId: tId };
      acc[key].matches.push(updatedMatch);
      return acc;
    }

    return acc;
  }, {});

  return Object.values(matchesByTournament);
};
