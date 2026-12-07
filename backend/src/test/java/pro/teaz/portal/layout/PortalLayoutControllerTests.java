package pro.teaz.portal.layout;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"prod", "test"})
class PortalLayoutControllerTests {

	private static final String URL = "/api/portal/layout";

	private static final String LAYOUT = """
			{"schema":1,"tiles":[
			  {"id":"a","type":"time","w":1,"h":1},
			  {"id":"b","type":"status","w":1,"h":2}
			],"knownTypes":["time","status"],"extra":"dropped"}""";

	@Autowired
	MockMvc mvc;

	private static RequestPostProcessor user(String subject) {
		return jwt().jwt(token -> token.subject(subject));
	}

	@Test
	void storesReadsAndResetsPerUser() throws Exception {
		mvc.perform(get(URL).with(user("alice"))).andExpect(status().isNotFound());

		mvc.perform(put(URL).with(user("alice")).contentType(MediaType.APPLICATION_JSON).content(LAYOUT))
			.andExpect(status().isNoContent());

		mvc.perform(get(URL).with(user("alice")))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.tiles.length()").value(2))
			.andExpect(jsonPath("$.tiles[1].type").value("status"))
			.andExpect(jsonPath("$.tiles[1].h").value(2))
			.andExpect(jsonPath("$.extra").doesNotExist());

		// Another user still has the default.
		mvc.perform(get(URL).with(user("bob"))).andExpect(status().isNotFound());

		// Overwrite, then reset.
		mvc.perform(put(URL).with(user("alice"))
			.contentType(MediaType.APPLICATION_JSON)
			.content("{\"schema\":1,\"tiles\":[],\"knownTypes\":[]}")).andExpect(status().isNoContent());
		mvc.perform(get(URL).with(user("alice"))).andExpect(jsonPath("$.tiles.length()").value(0));

		mvc.perform(delete(URL).with(user("alice"))).andExpect(status().isNoContent());
		mvc.perform(get(URL).with(user("alice"))).andExpect(status().isNotFound());
		// Deleting again is fine.
		mvc.perform(delete(URL).with(user("alice"))).andExpect(status().isNoContent());
	}

	@Test
	void requiresToken() throws Exception {
		mvc.perform(get(URL)).andExpect(status().isUnauthorized());
		mvc.perform(put(URL).contentType(MediaType.APPLICATION_JSON).content(LAYOUT))
			.andExpect(status().isUnauthorized());
	}

	@Test
	void rejectsMalformedLayouts() throws Exception {
		String[] bad = {
				"not json",
				"{\"schema\":2,\"tiles\":[],\"knownTypes\":[]}",
				"{\"schema\":1,\"knownTypes\":[]}",
				"{\"schema\":1,\"tiles\":[{\"id\":\"a\",\"type\":\"time\",\"w\":6,\"h\":1}],\"knownTypes\":[]}",
				"{\"schema\":1,\"tiles\":[{\"id\":\"a\",\"type\":\"time\",\"w\":1,\"h\":0}],\"knownTypes\":[]}",
				"{\"schema\":1,\"tiles\":[{\"id\":\"a\",\"type\":\"<script>\",\"w\":1,\"h\":1}],\"knownTypes\":[]}",
				"{\"schema\":1,\"tiles\":[{\"type\":\"time\",\"w\":1,\"h\":1}],\"knownTypes\":[]}",
				"{\"schema\":1,\"tiles\":[{\"id\":\"a\",\"type\":\"time\",\"w\":1,\"h\":1},{\"id\":\"a\",\"type\":\"time\",\"w\":1,\"h\":1}],\"knownTypes\":[]}",
				"{\"schema\":1,\"tiles\":[]}",
		};
		for (String body : bad) {
			mvc.perform(put(URL).with(user("carol")).contentType(MediaType.APPLICATION_JSON).content(body))
				.andExpect(status().isBadRequest());
		}
	}

	@Test
	void rejectsTooManyTiles() throws Exception {
		StringBuilder tiles = new StringBuilder();
		for (int i = 0; i <= PortalLayoutController.MAX_TILES; i++) {
			if (i > 0) tiles.append(',');
			tiles.append("{\"id\":\"t").append(i).append("\",\"type\":\"wiki\",\"w\":1,\"h\":1}");
		}
		mvc.perform(put(URL).with(user("dave"))
			.contentType(MediaType.APPLICATION_JSON)
			.content("{\"schema\":1,\"tiles\":[" + tiles + "],\"knownTypes\":[]}")).andExpect(status().isBadRequest());
	}

	@Test
	void rejectsOversizedBody() throws Exception {
		String padding = "x".repeat(PortalLayoutController.MAX_BYTES);
		mvc.perform(put(URL).with(user("erin"))
			.contentType(MediaType.APPLICATION_JSON)
			.content("{\"schema\":1,\"tiles\":[],\"knownTypes\":[],\"pad\":\"" + padding + "\"}"))
			.andExpect(status().isContentTooLarge());
	}

	@Test
	void getReturnsJson() throws Exception {
		mvc.perform(put(URL).with(user("frank")).contentType(MediaType.APPLICATION_JSON).content(LAYOUT));
		mvc.perform(get(URL).with(user("frank"))).andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON));
	}
}
