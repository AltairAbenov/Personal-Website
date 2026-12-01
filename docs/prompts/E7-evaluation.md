**Useful:**
- **A check that can be repeated:** a reusable script that can check the live site again after every upload. It covers the 404 page, charset, security headers, caching, dictionaries, the photo and privacy, so hosted testing is no longer a one-off manual check.
- **A correction to my own prompt:** I had suggested evaluating the dictionaries with `new Function`. The agent noticed that the site's own CSP blocks `eval` and `new Function`, so the script would have failed on the live site. It parses the object as JSON instead.
- **An honest local result:** it reported 7/21 against the local Python server and explained that all 14 failures come from that server ignoring `.htaccess`. With the headers emulated, the result was 21/21.

**Checked by me on the live site (1 Dec 2026):**
- I ran the same checks in Chrome on https://altairabenov.freedev.app. H-02, H-03 ×7, H-07a/b/c, H-11 ×3, A-01, D-01 ×3, D-02 and P-01 pass, and P-02 shows exactly one cookie, `__test`. The live server sends `text/html; charset=UTF-8`, so the agent's concern about the charset did not apply.
- **New finding while verifying:** the hosted photo is 7,410 bytes, not the 5,122 bytes in the repository. Its JPEG comment `CREATOR: gd-jpeg` shows that the host's File Manager re-encoded it with PHP GD during upload. It is still 160×200 with no EXIF data, so there is no privacy problem. This is recorded as a known limitation.

**Changed by me:** the old README advice to use `curl -sI` for hosted checks was replaced, because bot protection blocks curl. The README now points to this script and to a manual check of the http→https redirect.
