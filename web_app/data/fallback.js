// A tiny hand-written data set, used only if the IMDB file cannot be loaded.
// Label 1 = good review, 0 = bad review. Expect much lower accuracy than IMDB.
(() => {
  const good = [
    "i loved this movie", "the story was great and fun", "what a wonderful and happy film",
    "the acting was excellent", "i enjoyed every minute", "the songs were beautiful",
    "a funny movie with a great ending", "my family loved it", "the animals were amazing and cute",
    "it was good and i want to watch it again", "a brilliant story with lovely characters",
    "the best film i have seen this year", "exciting from start to finish", "i laughed and smiled a lot",
    "the hero was brave and kind", "superb music and great pictures", "a touching and beautiful story",
    "we had a fantastic time watching", "the jokes were very funny", "an enjoyable film for everyone",
    "great acting and a clever plot", "i really liked the ending", "a perfect movie for the weekend",
    "the cast did a wonderful job", "it made me feel happy", "a fun and exciting adventure",
    "excellent story and amazing songs", "i would watch this lovely film again",
    "the movie was great", "such a good and enjoyable film",
  ];
  const bad = [
    "i hated this movie", "the story was boring and slow", "what a terrible and silly film",
    "the acting was bad", "i wanted to sleep the whole time", "the songs were awful",
    "a dull movie with a poor ending", "my family disliked it", "it was a waste of time",
    "it was bad and i will not watch it again", "a stupid story with annoying characters",
    "the worst film i have seen this year", "boring from start to finish", "i was angry and tired",
    "the hero was rude and silly", "horrible music and ugly pictures", "a confusing and poor story",
    "we had a miserable time watching", "the jokes were not funny", "a disappointing film for everyone",
    "weak acting and a messy plot", "i really disliked the ending", "a terrible movie for the weekend",
    "the cast did a lazy job", "it made me feel bored", "a slow and dull adventure",
    "awful story and annoying songs", "i would never watch this dull film again",
    "the movie was bad", "such a poor and disappointing film",
  ];
  const rows = (from, to) => good.slice(from, to).map((t) => [1, t]).concat(bad.slice(from, to).map((t) => [0, t]));
  window.FALLBACK_DATA = {
    source: "Small hand-written sample (fallback)",
    train: rows(0, 22), val: rows(22, 26), test: rows(26, 30),
  };
})();
