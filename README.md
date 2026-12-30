# Evidencegrid website

Source of the Evidencegrid website, [evidencegrid.space](https://evidencegrid.space), in English and Ukrainian.

## Built with
Static HTML, CSS and JavaScript. No build step. Fonts and images are served from the site itself. Hosted on Cloudflare.

## Privacy
No cookies, no analytics and no tracking. The language choice is kept in the browser's local storage. Forms prepare an email in your own mail app and send nothing to a server.

## Structure
| Path | Content |
| --- | --- |
| `/` | English home page |
| `/how-it-works/`, `/ai-agents/`, `/who-its-for/`, `/trust/`, `/about/`, `/contact/`, `/privacy/`, `/legal/` | English pages |
| `/uk/` | Ukrainian version with the same pages |
| `/assets/` | Styles, script, fonts, brand files and images |
| `404.html`, `_headers`, `robots.txt`, `sitemap.xml`, `manifest.webmanifest` | Hosting and metadata files |

## Preview locally
```
python3 -m http.server 8000
```
Then open http://localhost:8000.

## Licence
All rights reserved, see [LICENSE](LICENSE). The fonts Tektur and Roboto Flex are third-party fonts under the [SIL Open Font License 1.1](https://openfontlicense.org).

## Contact
contact@evidencegrid.space
