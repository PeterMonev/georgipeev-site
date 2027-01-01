/**
 * What each service is called.
 *
 * The server sends only "which service" and the address. The names live here
 * because they are presentation: a service renaming itself is a change to one
 * line of a page, not a deployment of the server and a migration of the rows.
 * A kind that is not in this table is still shown, under its own name, rather
 * than disappearing — the safer failure of the two.
 */
const SERVICES: Record<string, string> = {
  spotify: "Spotify",
  appleMusic: "Apple Music",
  youTube: "YouTube",
  instagram: "Instagram",
  facebook: "Facebook",
};

export const serviceName = (kind: string) => SERVICES[kind] ?? kind;
