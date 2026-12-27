import { redirect, type ParsedLocation } from "@tanstack/react-router";

/**
 * The app used to live at the top of the site (/map, /scope, /home). It now
 * lives under /app, so the website and the app never share an address. An old
 * link, bookmark or shared address lands on the same page under /app, with its
 * query and hash intact.
 */
export function moved(to: string) {
  return ({ location, params }: { location: ParsedLocation; params: Record<string, string> }) => {
    throw redirect({
      to: to as "/app",
      params: params as never,
      search: location.search as never,
      hash: location.hash,
      replace: true,
    });
  };
}
