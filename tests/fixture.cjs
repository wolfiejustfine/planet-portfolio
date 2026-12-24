// A finished owner's planet, still with a clean history of visits.
module.exports = (page) =>
  page.addInitScript(() => {
    const key = 'planet.course.v2.demo';
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 2,
          done: 6,
          decor: 31,
          name: 'Мира',
          planet: 'Лучистая',
          grade: '9',
        }),
      );
  });
