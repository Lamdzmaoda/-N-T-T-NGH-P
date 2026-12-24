package org.example.backend.controller.auth;

import org.example.backend.configuration.MobileCallbackPolicy;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.web.MockHttpServletResponse;

import java.io.IOException;

import static org.junit.jupiter.api.Assertions.*;

class MobileCallbackTest {
    private static final String ONE = "exp://u.expo.dev/update/01a2a32a-1cb2-7f98-ae06-3984d6a7ae00/--/oauth2/callback";
    private static final String TWO = "exp://u.expo.dev/update/01a2a696-e576-738e-94f7-9e01726893db/--/oauth2/callback";
    private final AuthenticationController controller = new AuthenticationController(null,
            new MobileCallbackPolicy("", ONE + ", " + TWO + ",," + ONE));

    @ParameterizedTest
    @ValueSource(strings = {ONE, TWO, "mobile://oauth2/callback"})
    void forwardsCodeOnlyToSelectedCallback(String state) throws IOException {
        var response = new MockHttpServletResponse();
        controller.outboundGoogleMobileCallback("test+code&x", null, null, state, response);
        assertEquals(302, response.getStatus());
        assertEquals(state + "?code=test%2Bcode%26x", response.getRedirectedUrl());
        assertEquals("no-store", response.getHeader("Cache-Control"));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {" ", ONE + "/extra", ONE + "?x=1", TWO + "#fragment",
            "exp://u.expo.dev/update/other/--/oauth2/callback", "https://example.org/oauth2/callback"})
    void rejectsUnknownDestinations(String state) throws IOException {
        var response = new MockHttpServletResponse();
        controller.outboundGoogleMobileCallback("secret", null, null, state, response);
        assertEquals(400, response.getStatus());
        assertNull(response.getRedirectedUrl());
        assertFalse(response.getContentAsString().contains("secret"));
    }

    @Test
    void mergesOldAndNewSettings() {
        assertTrue(new MobileCallbackPolicy(ONE, "").allows(ONE));
        var policy = new MobileCallbackPolicy(ONE, TWO);
        assertTrue(policy.allows(ONE));
        assertTrue(policy.allows(TWO));
        assertTrue(new MobileCallbackPolicy("", "").allows(ONE));
        assertFalse(new MobileCallbackPolicy("", "").allows("exp://u.expo.dev/update/other/--/oauth2/callback"));
        assertTrue(new MobileCallbackPolicy("", "").allows("exp://u.expo.dev/update/11111111-2222-3333-4444-555555555555/--/oauth2/callback"));
    }

    @Test
    void returnsCancellationToOriginatingApp() throws IOException {
        var response = new MockHttpServletResponse();
        controller.outboundGoogleMobileCallback(null, "access_denied", null, TWO, response);
        assertEquals(TWO + "?error=access_denied", response.getRedirectedUrl());
    }
}
