package pro.teaz.portal.layout;

import java.util.List;

/**
 * The stored layout's shape (the frontend's PortalLayout in tiles/layout.ts).
 * Fields not listed here are dropped when it's stored.
 */
public record LayoutBody(Integer schema, List<Tile> tiles, List<String> knownTypes) {

	public record Tile(String id, String type, Integer w, Integer h) {
	}
}
