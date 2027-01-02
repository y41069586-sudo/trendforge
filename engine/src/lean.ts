/**
 * The thrifty way of a build (RISEBRICK_LEAN=1, the worker of the website sets it).
 * The first paid build spent over two dollars before the game was near its end:
 * about twenty conversations came before the first file, nearly all of them with the
 * strongest model. Here one strong head finds the idea, and the money goes into what
 * gets built. Nothing of this touches what a finished game has to pass.
 */
export const lean = () => process.env.RISEBRICK_LEAN === "1";

/**
 * Only somebody who names another game needs fresh reading on the web. For
 * everybody else the 500 games we have read already are on this machine, for free.
 */
export const namesAGame = (wish: string) =>
  /\b(?:recreate|remake|clone|copy of|similar to|inspired by|just like|games? like|wie (?:bei|in|das spiel)|ähnlich wie|nachbauen|nachmachen|so wie)\b/i.test(
    wish,
  );
