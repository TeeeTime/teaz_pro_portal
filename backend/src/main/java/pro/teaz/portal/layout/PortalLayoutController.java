package pro.teaz.portal.layout;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

import pro.teaz.portal.security.CurrentUser;

/**
 * The signed-in user's customized portal layout.
 *
 * <ul>
 * <li>GET: the stored layout, or 404 if the user never customized. The
 * frontend then shows its default — which is never stored, so users who
 * keep it follow along as it changes.</li>
 * <li>PUT: store it. Checked for shape and bounds only; the frontend owns
 * which tile types and sizes exist, and sanitizes whatever it loads.</li>
 * <li>DELETE: back to the default.</li>
 * </ul>
 * Last write wins: one user editing on two devices at once isn't worth
 * locking for.
 */
@RestController
@RequestMapping("/api/portal/layout")
public class PortalLayoutController {

	static final int MAX_BYTES = 64 * 1024;
	static final int MAX_TILES = 40;
	static final int MAX_WIDTH = 5;
	static final int MAX_HEIGHT = 4;
	private static final Pattern TOKEN = Pattern.compile("[A-Za-z0-9_-]{1,64}");

	private final PortalLayouts layouts;
	private final CurrentUser currentUser;
	private final JsonMapper json;

	PortalLayoutController(PortalLayouts layouts, CurrentUser currentUser, JsonMapper json) {
		this.layouts = layouts;
		this.currentUser = currentUser;
		this.json = json;
	}

	@GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
	public ResponseEntity<String> get() {
		return layouts.find(currentUser.id())
			.map(layout -> ResponseEntity.ok().contentType(MediaType.APPLICATION_JSON).body(layout))
			.orElseGet(() -> ResponseEntity.notFound().build());
	}

	@PutMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
	public ResponseEntity<Void> put(@RequestBody String body) {
		if (body.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) {
			throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE, "Layout too large");
		}
		LayoutBody layout;
		try {
			layout = json.readValue(body, LayoutBody.class);
		}
		catch (JacksonException e) {
			throw invalid("not a layout");
		}
		validate(layout);
		// Stored re-serialized: only the known fields, nothing else a client sent along.
		layouts.save(currentUser.id(), json.writeValueAsString(layout), Instant.now());
		return ResponseEntity.noContent().build();
	}

	@DeleteMapping
	public ResponseEntity<Void> delete() {
		layouts.delete(currentUser.id());
		return ResponseEntity.noContent().build();
	}

	static void validate(LayoutBody layout) {
		if (layout == null || !Objects.equals(layout.schema(), 1)) {
			throw invalid("schema must be 1");
		}
		List<LayoutBody.Tile> tiles = layout.tiles();
		if (tiles == null || tiles.size() > MAX_TILES) {
			throw invalid("tiles must be a list of at most " + MAX_TILES);
		}
		for (LayoutBody.Tile tile : tiles) {
			if (tile == null || tile.id() == null || tile.id().isBlank() || tile.id().length() > 64) {
				throw invalid("every tile needs an id");
			}
			if (tile.type() == null || !TOKEN.matcher(tile.type()).matches()) {
				throw invalid("every tile needs a type");
			}
			if (tile.w() == null || tile.w() < 1 || tile.w() > MAX_WIDTH || tile.h() == null || tile.h() < 1
					|| tile.h() > MAX_HEIGHT) {
				throw invalid("tiles are 1-" + MAX_WIDTH + " wide and 1-" + MAX_HEIGHT + " high");
			}
		}
		if (tiles.stream().map(LayoutBody.Tile::id).distinct().count() != tiles.size()) {
			throw invalid("tile ids must be unique");
		}
		List<String> known = layout.knownTypes();
		if (known == null || known.size() > 200
				|| known.stream().anyMatch(type -> type == null || !TOKEN.matcher(type).matches())) {
			throw invalid("knownTypes must be a list of types");
		}
	}

	private static ResponseStatusException invalid(String reason) {
		return new ResponseStatusException(HttpStatus.BAD_REQUEST, reason);
	}
}
