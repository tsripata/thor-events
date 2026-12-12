# English planet guide voices

Galaxy Flight plays `audio/en/zoe/<planet>.mp3` or `audio/en/butler/<planet>.mp3`
(planet = mercury, venus, earth, mars, jupiter, saturn, uranus, neptune).
If a file is missing, the page uses the browser's own English voice instead.

Made with ElevenLabs (model eleven_v4), flow d1xJ50GaiCcGvRs9HU5u:
- zoe: "Zoe - Young Clear Explainer" (v8k6SLWEkG5MBLwGuscW)
- butler: "James - English Butler" (xru6qZB94sJdkyqP12qN)

Each file reads the planet's English hello line, then its four English guide lines from `GUIDE_EN` / `GUIDE` in fly.html.
