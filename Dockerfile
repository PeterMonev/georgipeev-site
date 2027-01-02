# The whole site in one image: the React build and the server that hands it
# out, exactly as they run on a developer's machine, with nothing extra.
#
# Three stages. Only the last one ships: it carries the .NET runtime, the
# published app and the migrations, and neither the Node toolchain nor the
# .NET SDK -- about 110 MB of runtime against well over a gigabyte of build
# tools.

# ---------------------------------------------------------------- the client
FROM node:24-bookworm-slim AS client
WORKDIR /src

# The lock file alone first. Docker caches a layer by the files that went into
# it, so as long as the dependencies have not changed this whole install is
# reused and a deployment of a one-line change does not reinstall npm.
COPY client/package.json client/package-lock.json ./client/
WORKDIR /src/client
RUN npm ci

# Vite writes into GeorgiPeev.Web/wwwroot, a sibling of the client folder --
# the same arrangement as in the repository, so the config needs no special
# case for the image.
COPY client/ ./
RUN mkdir -p /src/GeorgiPeev.Web/wwwroot && npm run build

# ---------------------------------------------------------------- the server
FROM mcr.microsoft.com/dotnet/sdk:10.0-noble AS server
WORKDIR /src

# Project files first, for the same caching reason. .editorconfig travels with
# them: it is what tells the analysers that the migrations EF scaffolds are
# generated code. Without it the build fails on rules nobody is meant to fix
# in a generated file.
COPY Directory.Build.props global.json .editorconfig ./
COPY GeorgiPeev.Web/GeorgiPeev.Web.csproj ./GeorgiPeev.Web/
# Restored for the runtime the container actually is. Without it, publish keeps
# every platform SkiaSharp ships native code for -- Windows and macOS builds
# and their debug symbols included, which measured 485 MB of an image that is
# only ever a Linux one. Restoring with the identifier keeps the plain target
# as well, which the migration bundle needs.
RUN dotnet restore GeorgiPeev.Web/GeorgiPeev.Web.csproj --runtime linux-x64

COPY GeorgiPeev.Web/ ./GeorgiPeev.Web/
# The texts of the pages, which the server reads as well: see SiteCatalog.
COPY client/src/site/words.json ./client/src/site/
# The built site, so publish picks it up as static content.
COPY --from=client /src/GeorgiPeev.Web/wwwroot/ ./GeorgiPeev.Web/wwwroot/

RUN dotnet publish GeorgiPeev.Web/GeorgiPeev.Web.csproj \
    --configuration Release \
    --runtime linux-x64 \
    --self-contained false \
    --no-restore \
    --output /app

# The migrations as a program of their own.
#
# A bundle is an executable holding every migration and the model they expect.
# It is built against the runtime, not with its own copy of it: the final image
# already carries .NET, and a self-contained bundle would need a restore for a
# named runtime and add about seventy megabytes for nothing. It means the database is brought up to date by a step that either
# finishes or fails before the server is ever started -- rather than by the
# server itself, which could otherwise come up serving traffic against a
# half-migrated database.
# The placeholder connection string is not a secret and reaches no database:
# building a bundle runs Program.cs to find the DbContext, and Program.cs
# refuses to start without one. The real connection is handed to the finished
# bundle at deploy time.
RUN dotnet tool install --global dotnet-ef --version 10.* \
    && ConnectionStrings__Db="Host=localhost;Database=build;Username=build;Password=build" \
       /root/.dotnet/tools/dotnet-ef migrations bundle \
        --project GeorgiPeev.Web/GeorgiPeev.Web.csproj \
        --configuration Release \
        --output /app/migrate \
        --force

# ----------------------------------------------------------------- what runs
FROM mcr.microsoft.com/dotnet/aspnet:10.0-noble AS final
WORKDIR /app

# Georgi's dates are written in Sofia time and in Bulgarian, both in the page
# titles a crawler reads and on the site itself. The runtime image carries the
# language data but not the time zones, and a missing zone is not a wrong
# date -- it is an exception on the first request.
RUN apt-get update \
    && apt-get install -y --no-install-recommends tzdata \
    && rm -rf /var/lib/apt/lists/*

COPY --from=server /app ./

# The pictures live in object storage on this host, so the running user needs
# no write access anywhere -- except that disk storage is still the fallback
# the app is built with, and it makes its folder on startup. Giving the folder
# to that user costs nothing and turns a crash into a working container if
# anyone ever runs this image without the storage settings, or on a server
# where the disk is the right answer.
RUN mkdir -p /app/App_Data && chown -R $APP_UID:$APP_UID /app/App_Data

USER $APP_UID

EXPOSE 8080

# Migrations, then the server, in one process chain: if the migrations fail the
# container never starts, the platform keeps the previous version running, and
# the failure is in the deploy log rather than in a visitor's browser.
#
# The port comes from the host -- Render hands it over in PORT -- with a
# sensible default for running the image by hand.
ENTRYPOINT ["/bin/sh", "-c", \
    "./migrate --connection \"$ConnectionStrings__Db\" \
     && ASPNETCORE_URLS=http://+:${PORT:-8080} exec dotnet GeorgiPeev.Web.dll"]
