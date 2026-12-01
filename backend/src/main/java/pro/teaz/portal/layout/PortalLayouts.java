package pro.teaz.portal.layout;

import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Each user's customized portal layout, as the frontend's JSON (table
 * portal_layout). Opaque here: which tile types exist and which sizes they
 * allow is the frontend's knowledge (tiles/registry.ts).
 */
@Repository
public class PortalLayouts {

	private final JdbcClient jdbc;

	PortalLayouts(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	public Optional<String> find(String userId) {
		return jdbc.sql("SELECT layout FROM portal_layout WHERE user_id = ?")
				.param(userId)
				.query(String.class)
				.optional();
	}

	/** Stores the user's layout, replacing an earlier one. */
	public void save(String userId, String layout, Instant now) {
		int updated = jdbc.sql("UPDATE portal_layout SET layout = ?, updated_at = ? WHERE user_id = ?")
				.params(layout, now.atOffset(ZoneOffset.UTC), userId)
				.update();
		if (updated == 0) {
			jdbc.sql("INSERT INTO portal_layout (user_id, layout, updated_at) VALUES (?, ?, ?)")
					.params(userId, layout, now.atOffset(ZoneOffset.UTC))
					.update();
		}
	}

	public void delete(String userId) {
		jdbc.sql("DELETE FROM portal_layout WHERE user_id = ?").param(userId).update();
	}
}
