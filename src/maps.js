import day0 from './maps/day0.webp';
import day1 from './maps/day1.webp';
import day2 from './maps/day2.webp';
import day3 from './maps/day3.webp';
import day4 from './maps/day4.webp';
import day5 from './maps/day5.webp';
import day6 from './maps/day6.webp';
import night0 from './maps/night0.webp';
import night1 from './maps/night1.webp';
import night2 from './maps/night2.webp';
import night3 from './maps/night3.webp';
import night4 from './maps/night4.webp';
import night5 from './maps/night5.webp';
import night6 from './maps/night6.webp';
const day = [day0, day1, day2, day3, day4, day5, day6];
const night = [night0, night1, night2, night3, night4, night5, night6];
export function mapFor(d) {
  const phase = !d || (d.legacy && d.done !== 6) ? 5 : d.done;
  return (d?.night ? night : day)[phase];
}
