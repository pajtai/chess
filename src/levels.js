export const LEVELS = [
  { id: 1, name: 'Beginner', maxRating: 1100 },
  { id: 2, name: 'Novice', maxRating: 1400 },
  { id: 3, name: 'Intermediate', maxRating: 1750 },
  { id: 4, name: 'Advanced', maxRating: 2100 },
  { id: 5, name: 'Expert', maxRating: Infinity },
];

/** Maps a Lichess puzzle rating to one of our five levels. */
export const levelForRating = (rating) => LEVELS.find((l) => rating < l.maxRating).id;
