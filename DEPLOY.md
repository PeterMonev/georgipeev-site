# Deploying

The site is one container: the React build and the ASP.NET server that hands it
out. The database is PostgreSQL on Neon, the pictures are on Cloudflare R2.
Everything below is free to run — the paid step, later, is a domain name.

## What happens on a deployment

1. Render builds `Dockerfile`: Node builds the client, the .NET SDK publishes
   the server, and both are copied into a runtime image with no build tools in
   it.
2. The container starts and runs `./migrate` — the migrations as a program of
   their own. If a migration fails the container never starts, Render keeps the
   previous version serving, and the failure is in the deploy log.
3. The server starts, creates any admin account listed in the environment that
   does not exist yet, and answers on the port Render hands it.

## Setting it up, once

### 1. The database, on Neon

Create a project at [neon.com](https://neon.com) in the Frankfurt region, named
`georgipeev`. Copy the connection string it shows and rewrite it in the form
Npgsql reads:

```
Host=<host>;Port=5432;Database=<database>;Username=<user>;Password=<password>;SSL Mode=Require
```

Neon shows a `postgresql://user:pass@host/db` URL by default. Both forms work,
but the one above is the one the rest of this project uses.

Nothing else is needed: the tables are created by the first deployment.

### 2. The service, on Render

At [render.com](https://render.com), **New → Blueprint**, point it at this
repository and let it read `render.yaml`. It will ask for every value marked
`sync: false`:

| Setting | Where it comes from |
| --- | --- |
| `ConnectionStrings__Db` | step 1 |
| `Photos__R2__Endpoint` | Cloudflare R2, the S3 API address of the bucket |
| `Photos__R2__Bucket` | `georgipeev-media` |
| `Photos__R2__AccessKey` / `SecretKey` | the R2 API token |
| `Photos__R2__PublicBaseUrl` | the bucket's public address, `https://pub-….r2.dev` |
| `Admins__0__Email` / `Password` | an admin account to create on first start |
| `Admins__1__Email` / `Password` | the second one |

The same values are already in User Secrets on the development machine
(`dotnet user-secrets list` in `GeorgiPeev.Web`), which is where to read them
from rather than hunting through Cloudflare again.

### 3. Afterwards

Open the Render address. `/healthz` should answer, the home page should carry
its own `<title>`, and `/admin/login` should take one of the accounts above.

**Change the admin passwords from inside the site** once it is up. The ones in
Render were only used to create the accounts; they stay readable in the Render
panel, and the account's real password is whatever it is changed to.

### 4. Count the proxies, once

The booking form allows five enquiries in ten minutes per address and the
sign-in ten tries, and the address comes from `X-Forwarded-For`. Every proxy adds an entry to that header
and Render does not document how many there are, so `Proxy__Hops` starts at 1
and has to be checked against the live site. Empty enquiries are refused but
still counted, so nothing is stored:

```
for i in 1 2 3 4 5 6; do curl -s -o /dev/null -w "%{http_code}\n" -X POST -H "Content-Type: application/json" -d "{}" https://<site>/api/enquiries; done
```

Five times 400 and then 429. Straight after that:

| Try | Expected | Otherwise |
| --- | --- | --- |
| The same request from another network, such as a phone on mobile data | 400 | 429: everybody shares one count, raise `Proxy__Hops` by one |
| The same request from the first machine with `-H "X-Forwarded-For: 203.0.113.9"` | 429 | 400: a made-up address is believed, lower `Proxy__Hops` by one |

## Things worth knowing

**The free Render service sleeps.** After fifteen minutes with no visitors the
container stops, and the next visitor waits while it starts again — the better
part of a minute, counting the migrations step. That is fine while Georgi is
reviewing and not fine once the site is public: the fix is Render's cheapest
paid instance, or the netcup VPS that was always the plan.

**Pictures survive a redeployment, the database survives everything.** Nothing
is stored in the container: it is replaced wholesale on every deployment.

**Nobody is signed out by a deployment.** The keys that seal the sign-in cookie
are in the database, in `data_protection_keys`. Emptying that table signs
everybody out, which is also the way to do it on purpose.

**The privacy page names the hosts.** It says the data is in Frankfurt, with
Render and Neon, and that the pictures come from Cloudflare. When one of them
changes, `PrivacyPage.tsx` changes with it.

**The browser is told where pictures may come from.** `SecurityHeaders.cs`
allows this site, YouTube's thumbnails and the address in
`Photos__R2__PublicBaseUrl`, and nothing else. A picture from anywhere new
stays blank until it is added there.

**The image is Ubuntu, not Alpine.** SkiaSharp, which resizes the photographs,
ships native code built against glibc; on Alpine's musl it does not load at
all. The Ubuntu runtime image is about 300 MB against Alpine's 120 MB, and it
works.

## Running the image by hand

```
docker build -t georgipeev .
docker run -p 8080:8080 -e "ConnectionStrings__Db=Host=host.docker.internal;Port=5432;Database=georgipeev;Username=postgres;Password=…" georgipeev
```

With no `Photos__Storage` it falls back to disk storage inside the container,
which is the right behaviour for a look around and the wrong one for a server.
