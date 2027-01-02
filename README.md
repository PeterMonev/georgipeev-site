# georgipeev-site

The website of the singer Georgi Peev: concerts, news, songs, photographs, a
biography and a form for booking enquiries, in Bulgarian and English. Everything
on it is edited from an admin area on the site itself.

## How it is put together

| Folder | What it is |
| --- | --- |
| `GeorgiPeev.Web` | The server: ASP.NET Core minimal APIs on .NET 10, EF Core, PostgreSQL. One folder per feature under `Features`. |
| `client` | The pages: React 19 and TypeScript, built by Vite into the server's `wwwroot`. |
| `GeorgiPeev.Web.Tests` | Integration tests that start the real server against a real PostgreSQL. |
| `art` | The turntable, the records and the tickets, as Blender scripts, and what turns their pictures into files for the pages. |

It is one application and one container. The server hands out the built client,
answers under `/api`, and writes the title and the description of every public
page into the HTML, so search engines and link previews see them without
running any JavaScript. The picture beside a shared link to a concert is its
ticket, which the server prints for each one: see `TicketPicture.cs`.

An empty site does not start out empty: the first time the server runs against
a database without a biography it writes in his, in both languages, and the
songs that are out. The words are in `GeorgiPeev.Web/Data/FirstWords`. From
then on they belong to the admin area, and nothing written there is touched.

Every other heading, button and sentence is in `client/src/site/words.json`,
which the pages and the server both read. The admin keeps only what was changed
there, under Pages, together with the photographs chosen for a particular spot.
Set `FirstWords` to `false` to start with nothing.

Photographs go to Cloudflare R2 on the server and to a local folder during
development.

## Running it

You need the .NET 10 SDK, Node with npm, and a PostgreSQL to talk to.

Tell the server where the database is, and which admin account to create. Both
go into User Secrets, which live outside the repository:

```
cd GeorgiPeev.Web
dotnet user-secrets set "ConnectionStrings:Db" "Host=localhost;Port=5432;Database=georgipeev;Username=postgres;Password=<password>"
dotnet user-secrets set "Admins:0:Email" "<email>"
dotnet user-secrets set "Admins:0:Password" "<password>"
```

Create the tables. This needs the EF tool, `dotnet tool install --global dotnet-ef`:

```
dotnet ef database update
```

Then start the two halves, each in its own terminal:

```
dotnet run --project GeorgiPeev.Web --launch-profile http
```

```
cd client
npm ci
npm run dev
```

Open <http://localhost:5173>. Vite serves the pages and passes `/api` and
`/media` on to the server on port 5038. The admin area is at `/admin`.

## Checking a change

```
cd client
npm run lint
npm test
npm run build
```

```
dotnet test
```

`npm test` covers what is only arithmetic: the hour on the nights the clocks
change, addresses made from titles, the timing of the home page's film. `dotnet
test` covers the rest.

Its tests start a throwaway PostgreSQL in a container, so Docker has to be
running. The two that talk to the real R2 bucket skip themselves when its keys
are not in User Secrets.

The same checks, and a build of the Docker image, run on every pull request.

## Deploying

See [DEPLOY.md](DEPLOY.md).

## Licence

All rights reserved. See [LICENSE](LICENSE). The typefaces are not ours: Prata
and Golos Text come under the SIL Open Font License, which lies beside their
files in `GeorgiPeev.Web/Features/Concerts/Ticket`.
