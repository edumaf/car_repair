# European data for each car

Three files in `data/europe/`, made here from official sources. They ship inside the app, so everything works offline.
**Never edit the JSON by hand**: change the script and run it again. `src/core/europe/europe.test.ts` checks the result.

| File | What it says | Source | Licence |
|---|---|---|---|
| `recalls.json` | Safety recalls per model and build years | [EU Safety Gate](https://ec.europa.eu/safety-gate-alerts/) weekly reports, 2005 on | Reuse allowed, name the source (© European Union) |
| `inspections.json` | How many fail the yearly inspection first time, and which parts fail more than on other cars of that age | [DVSA anonymised MOT results](https://www.data.gov.uk/dataset/e3939ef8-30c7-4ca8-9c7c-ad9475cc9b2f/anonymised-mot-tests-and-results), 2024 | Open Government Licence v3.0 |
| `crash_tests.json` | US crash-test stars where the same model was sold there, or the address and year of the Euro NCAP page | [NHTSA ratings](https://www.nhtsa.gov/nhtsa-datasets-and-apis), euroncap.com | NHTSA: public domain. Euro NCAP: its results may not be copied in a commercial app, so we only link |

A car is matched by make, model name and years (`cars.py`). **When a record could belong to two generations, or its name isn't
clearly one of ours, it's left out.** A missing recall is better than a wrong one, and the app says the list isn't complete.

## Running it

After adding or renaming models, run all three again (the tests fail if a file mentions a car that no longer exists).
Downloads go in a folder outside the repository.

1. **Recalls.** Each weekly report is one XML file, in English and Romanian:
   `https://ec.europa.eu/safety-gate-alerts/api/download/weeklyReport/detail/xml/<id>?language=en&search=WEB_REPORT%7C:%7C<id>,`
   (ids are on the site's weekly report list; `language=ro` for Romanian). Then
   `python3 recalls.py <folder with English files> <folder with Romanian files>`.
   The Romanian text is the Commission's machine translation, so the app shows our own short headline (`recall_titles.py` sorts
   each alert into a part and a danger) and the official text only on tap, marked as machine-translated.
2. **Yearly inspection.** Download one year of "test results", "test items" and the lookup tables; unzip to `r/`, `i/` and `lk/`.
   `pip install duckdb`, then `python3 mot_aggregate.py <folder>` and `python3 inspections.py <folder>/agg.duckdb`.
   Tyres, wipers and washers are left out of the parts list: they say more about the owner than about the model.
3. **Crash tests.** `python3 crash.py <euro ncap list> <cache folder>`. The list has one line per test page,
   `https://www.euroncap.com/en/results/<make>/<model>/<number>|<year>|<name>`, from the site's sitemap and page descriptions.
   The first run makes about 6,000 requests to NHTSA; the cache makes the next ones quick.
