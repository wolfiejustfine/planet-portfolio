// A finished owner's planet, still with a clean history of visits.
module.exports = (page, level = 0) =>
  page.addInitScript((level) => {
    const key = level ? 'planet.course.v3.demo' : 'planet.course.v2.demo';
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          version: level ? 3 : 2,
          projects: Array.from({ length: 6 }, (_, i) =>
            Array.from({ length: level }, (_, j) => ({
              id: i + '-' + j,
              title: 'Работа ' + j,
              skill: 'Навык ' + i,
              link: '',
            })),
          ),
          done: 6,
          decor: 31,
          name: 'Мира',
          planet: 'Лучистая',
          grade: '9',
        }),
      );
  }, level);
